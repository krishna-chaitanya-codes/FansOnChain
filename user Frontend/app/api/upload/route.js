import { NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_FILE_SIZE_BYTES = 100 * 1024;

export async function POST(request) {
    try {
        const { dataUrl, fileName } = await request.json();

        if (!dataUrl || !fileName) {
            return NextResponse.json(
                { message: "Missing file data or filename" },
                { status: 400 }
            );
        }

        const matches = dataUrl.match(/^data:(.*);base64,(.*)$/);
        if (!matches) {
            return NextResponse.json(
                { message: "Invalid data URL format" },
                { status: 400 }
            );
        }

        const [, mimeType, base64Data] = matches;
        const buffer = Buffer.from(base64Data, "base64");

        if (buffer.length > MAX_FILE_SIZE_BYTES) {
            return NextResponse.json(
                { message: "File exceeds 100KB limit" },
                { status: 400 }
            );
        }

        const uploadsDir = path.join(process.cwd(), "public", "uploads");
        await mkdir(uploadsDir, { recursive: true });

        const sanitizedName = fileName.replace(/[^a-zA-Z0-9.\-_]/g, "_");
        const extensionFromMime = mimeType?.split("/")?.[1] || "bin";
        const ensuredName = sanitizedName.includes(".")
            ? sanitizedName
            : `${sanitizedName}.${extensionFromMime}`;
        const uniqueName = `${Date.now()}-${ensuredName}`;
        const filePath = path.join(uploadsDir, uniqueName);

        await writeFile(filePath, buffer);

        const origin =
            request.headers.get("origin") ||
            process.env.NEXT_PUBLIC_APP_URL ||
            "";
        const relativeUrl = `/uploads/${uniqueName}`;
        const absoluteUrl = origin ? `${origin}${relativeUrl}` : relativeUrl;

        return NextResponse.json({ url: absoluteUrl });
    } catch (error) {
        console.error("Media upload failed:", error);
        return NextResponse.json(
            { message: `Failed to upload media: ${error.message}` },
            { status: 500 }
        );
    }
}

