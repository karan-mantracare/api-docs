import crypto from "crypto";
import readline from "readline";
import { loadEnvFiles } from "./load-env";
import { getPool } from "../src/lib/db";

loadEnvFiles();

function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

function parseArgs(): { name?: string; email?: string } {
  const args = process.argv.slice(2);
  const result: { name?: string; email?: string } = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--name" && args[i + 1]) {
      result.name = args[++i];
    } else if (args[i] === "--email" && args[i + 1]) {
      result.email = args[++i];
    }
  }
  return result;
}

function promptText(question: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

function promptHidden(question: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const stdin = process.stdin;
    const stdout = process.stdout;

    if (!stdin.isTTY) {
      let data = "";
      stdin.setEncoding("utf8");
      stdin.once("data", (chunk) => {
        data += chunk;
        resolve(data.split(/\r?\n/)[0] ?? "");
      });
      stdin.once("error", reject);
      return;
    }

    stdout.write(question);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");

    let password = "";
    const onData = (ch: string) => {
      for (const char of ch) {
        if (char === "\n" || char === "\r" || char === "\u0004") {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.removeListener("data", onData);
          stdout.write("\n");
          resolve(password);
          return;
        }
        if (char === "\u0003") {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.removeListener("data", onData);
          stdout.write("\n");
          process.exit(1);
        }
        if (char === "\u007f" || char === "\b") {
          if (password.length > 0) {
            password = password.slice(0, -1);
          }
        } else {
          password += char;
        }
      }
    };

    stdin.on("data", onData);
  });
}

async function main() {
  const args = parseArgs();
  const name = args.name || (await promptText("Full name: "));
  const email = (args.email || (await promptText("Email: "))).toLowerCase();

  if (!name) {
    console.error("Error: Name is required.");
    process.exit(1);
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.error("Error: A valid email address is required.");
    process.exit(1);
  }

  const password = await promptHidden("Password (hidden, min 8 chars): ");
  if (password.length < 8) {
    console.error("Error: Password must be at least 8 characters long.");
    process.exit(1);
  }

  if (process.stdin.isTTY) {
    const confirm = await promptHidden("Confirm password: ");
    if (password !== confirm) {
      console.error("Error: Passwords do not match.");
      process.exit(1);
    }
  }

  const passwordHash = hashPasswordScrypt(password);

  const pool = getPool();
  try {
    const existing = await pool.query(
      `SELECT id FROM users WHERE LOWER(email) = LOWER($1)`,
      [email]
    );
    if (existing.rowCount && existing.rowCount > 0) {
      console.error(`Error: A user with email "${email}" already exists.`);
      process.exit(1);
    }

    const res = await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, created_on`,
      [name, email, passwordHash]
    );
    const created = res.rows[0];
    console.log(
      `User created successfully:\n  ID: ${created.id}\n  Name: ${created.name}\n  Email: ${created.email}\n  Created: ${created.created_on.toISOString()}`
    );
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Failed to create user:", err);
  process.exit(1);
});
