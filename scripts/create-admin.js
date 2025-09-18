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

async function createDefaultAdmin() {
  try {
    console.log("🚀 Creating default admin user...");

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

    // Define Admin model
    const Admin = sequelize.define(
      "Admin",
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          primaryKey: true,
        },
        username: {
          type: DataTypes.STRING,
          unique: true,
          allowNull: false,
        },
        password: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        email: {
          type: DataTypes.STRING,
          allowNull: true,
          validate: {
            isEmail: true,
          },
        },
        full_name: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        is_active: {
          type: DataTypes.BOOLEAN,
          defaultValue: true,
          allowNull: false,
        },
      },
      {
        tableName: "admins",
        timestamps: true,
        createdAt: "created_at",
        updatedAt: "updated_at",
      }
    );

    // Test connection
    await sequelize.authenticate();
    console.log("✅ Database connection established successfully.");

    // Sync models (create tables if they don't exist)
    await sequelize.sync({ alter: true });
    console.log("✅ Database models synchronized.");

    // Check if admin already exists
    const existingAdmin = await Admin.findOne({
      where: { username: "admin" },
    });

    if (existingAdmin) {
      console.log("ℹ️  Admin user already exists with username 'admin'");
      console.log("   Full name:", existingAdmin.full_name);
      console.log("   Email:", existingAdmin.email);
      console.log("   Active:", existingAdmin.is_active);
    } else {
      // Create default admin user
      const admin = await Admin.create({
        username: "admin",
        password: "admin123", // In production, use bcrypt to hash passwords
        email: "admin@diskominfo-bogor.go.id",
        full_name: "Administrator",
        is_active: true,
      });

      console.log("✅ Default admin user created successfully!");
      console.log("   Username: admin");
      console.log("   Password: admin123");
      console.log("   Full name:", admin.full_name);
      console.log("   Email:", admin.email);
    }

    console.log("\n🎉 Admin setup completed!");
    console.log("You can now login with:");
    console.log("   Username: admin");
    console.log("   Password: admin123");

    process.exit(0);
  } catch (error) {
    console.error("❌ Failed to create admin user:", error.message);
    process.exit(1);
  }
}

createDefaultAdmin();
