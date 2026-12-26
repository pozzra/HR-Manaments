import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const headers = request.headers;
  const forwarded = headers.get("x-forwarded-for");
  const realIp = headers.get("x-real-ip");
  const ip =
    (forwarded ? forwarded.split(",")[0].trim() : null) ||
    realIp ||
    "127.0.0.1";

  const city = headers.get("x-vercel-ip-city");
  const country = headers.get("x-vercel-ip-country");
  const location =
    city && country
      ? `${decodeURIComponent(city)}, ${country}`
      : country || "Local / Office Network";

  return NextResponse.json({
    ok: true,
    ipAddress: ip === "::1" ? "127.0.0.1" : ip,
    location,
  });
}
