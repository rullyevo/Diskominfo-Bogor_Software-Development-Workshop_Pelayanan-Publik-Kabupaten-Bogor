import { NextResponse } from "next/server";
import { Admin } from "@/lib/sequelize";
import bcrypt from "bcryptjs";

export async function POST(request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email dan password wajib diisi" },
        { status: 400 }
      );
    }

    // Find admin by email (no is_active filter to match current schema)
    const admin = await Admin.findOne({
      where: { email: email },
      attributes: ["id", "email", "username", "password"],
    });

    if (!admin) {
      return NextResponse.json(
        { error: "Email atau password salah" },
        { status: 401 }
      );
    }

    // Compare bcrypt password
    const passwordMatch = await bcrypt.compare(password, admin.password);
    if (!passwordMatch) {
      return NextResponse.json(
        { error: "Email atau password salah" },
        { status: 401 }
      );
    }

    // Return success with admin info (without password)
    const adminInfo = {
      id: admin.id,
      username: admin.username,
      email: admin.email,
    };

    return NextResponse.json({
      success: true,
      message: "Login berhasil",
      admin: adminInfo,
    });
  } catch (error) {
    console.error("Admin auth error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server" },
      { status: 500 }
    );
  }
}
