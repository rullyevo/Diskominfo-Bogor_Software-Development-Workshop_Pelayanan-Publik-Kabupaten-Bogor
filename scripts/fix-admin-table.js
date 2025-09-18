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

async function fixAdminTable() {
  try {
    console.log("🔧 Fixing admin table...");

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

    // First, let's check if the admins table exists and what's in it
    const [results] = await sequelize.query(
      "SELECT * FROM admins LIMIT 5"
    );
    
    console.log("Current admin records:", results);

    // Add full_name column if it doesn't exist
    try {
      await sequelize.query(
        "ALTER TABLE admins ADD COLUMN full_name VARCHAR(255)"
      );
      console.log("✅ Added full_name column");
    } catch (error) {
      if (error.message.includes("already exists")) {
        console.log("ℹ️  full_name column already exists");
      } else {
        throw error;
      }
    }

    // Update any null full_name values
    await sequelize.query(
      "UPDATE admins SET full_name = 'Administrator' WHERE full_name IS NULL"
    );

    // Update any null email values
    await sequelize.query(
      "UPDATE admins SET email = 'admin@diskominfo-bogor.go.id' WHERE email IS NULL"
    );

    console.log("✅ Admin table fixed successfully!");

    // Now let's check if we have any admin users
    const [adminResults] = await sequelize.query(
      "SELECT * FROM admins"
    );

    if (adminResults.length === 0) {
      console.log("No admin users found, creating default admin...");
      await sequelize.query(`
        INSERT INTO admins (id, username, password, email, full_name, is_active, created_at, updated_at)
        VALUES (
          gen_random_uuid(),
          'admin',
          'admin123',
          'admin@diskominfo-bogor.go.id',
          'Administrator',
          true,
          NOW(),
          NOW()
        )
      `);
      console.log("✅ Default admin user created!");
    } else {
      console.log("Admin users found:");
      adminResults.forEach(admin => {
        console.log(`  - Username: ${admin.username}, Full Name: ${admin.full_name}, Email: ${admin.email}`);
      });
    }

    console.log("\n🎉 Admin table setup completed!");
    console.log("You can now login with:");
    console.log("   Username: admin");
    console.log("   Password: admin123");

    process.exit(0);
  } catch (error) {
    console.error("❌ Failed to fix admin table:", error.message);
    process.exit(1);
  }
}

fixAdminTable();
