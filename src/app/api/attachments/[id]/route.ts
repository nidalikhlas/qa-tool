import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import fs from 'fs';
import path from 'path';

// GET /api/attachments/[id] - PDF Requirement: "Serve via controlled route"
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    // 1. Look up the attachment in the database
    const attachment = await prisma.attachment.findUnique({
      where: { id }
    });

    if (!attachment) {
      return new NextResponse('Image not found', { status: 404 });
    }

    // 2. Find the file on the server
    const filePath = path.join(process.cwd(), 'uploads', attachment.path);
    
    if (!fs.existsSync(filePath)) {
      return new NextResponse('Image file missing from server', { status: 404 });
    }

    // 3. Read the file
    const fileBuffer = fs.readFileSync(filePath);

    // 4. Serve the file securely with the correct MIME type
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': attachment.mimeType,
        'Cache-Control': 'public, max-age=31536000, immutable', // Cache for performance
      },
    });
  } catch (error) {
    console.error("SERVE ERROR:", error);
    return new NextResponse('Failed to retrieve image', { status: 500 });
  }
}