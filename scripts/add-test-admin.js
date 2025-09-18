const { Sequelize, DataTypes } = require("sequelize");
const fs = require("fs");
const path = require("path");

// Check if .env file exists and load environment variables
const envPath = path.join(__dirname, "..", ".env");
if (fs.existsSync(envPath)) {
  require("dotenv").config({ path: envPath });
  console.log("📝 Loaded environment variables from .env file");
} else {
  console.log("⚠️  .env file not found, using default configuration");
}

async function addTestAdmin() {
  try {
    console.log("🚀 Adding test admin user...");

    let sequelize;

    // Check if DATABASE_URL is provided
    if (process.env.DATABASE_URL) {
      console.log("📊 Using PostgreSQL from DATABASE_URL...");

      const isLocal =
        process.env.DATABASE_URL.includes("localhost") ||
        process.env.DATABASE_URL.includes("127.0.0.1") ||
        process.env.DATABASE_URL.includes("postgres://");

      sequelize = new Sequelize(process.env.DATABASE_URL, {
        dialect: "postgres",
        dialectOptions: isLocal
          ? {}
          : {
              ssl: {
                require: true,
                rejectUnauthorized: false,
              },
            },
        logging: false,
      });
    } else {
      console.log("📊 Using SQLite for local development...");

      const dbPath = path.join(__dirname, "..", "database.sqlite");
      sequelize = new Sequelize({
        dialect: "sqlite",
        storage: dbPath,
        logging: false,
      });
    }

    // Test connection
    await sequelize.authenticate();
    console.log("✅ Database connection established successfully.");

    // Check if admin user already exists
    const [existingAdmin] = await sequelize.query(
      "SELECT * FROM admins WHERE username = 'admin'"
    );

    if (existingAdmin.length > 0) {
      console.log("ℹ️  Admin user already exists, updating password...");
      await sequelize.query(
        "UPDATE admins SET password = 'admin123' WHERE username = 'admin'"
      );
      console.log("✅ Admin password updated!");
    } else {
      console.log("Creating new admin user...");
      await sequelize.query(`
        INSERT INTO admins (id, username, password, email, full_name, is_active, role, created_at, updated_at)
        VALUES (
          gen_random_uuid(),
          'admin',
          'admin123',
          'admin@diskominfo-bogor.go.id',
          'Administrator',
          true,
          'ADMIN',
          NOW(),
          NOW()
        )
      `);
      console.log("✅ Admin user created!");
    }

    console.log("\n🎉 Test admin setup completed!");
    console.log("You can now login with:");
    console.log("   Username: admin");
    console.log("   Password: admin123");

    process.exit(0);
  } catch (error) {
    console.error("❌ Failed to add test admin:", error.message);
    process.exit(1);
  }
}

addTestAdmin();
