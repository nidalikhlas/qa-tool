import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import fs from 'fs';
import path from 'path';

export async function POST(request: Request) {
  try {
    // 1. SECURE THE ROUTE: Must be logged in to upload
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const targetId = formData.get('targetId') as string;
    const targetType = formData.get('targetType') as string; // 'POST' or 'REPLY'

    if (!file || !targetId || !targetType) {
      return NextResponse.json({ error: 'Missing required upload data' }, { status: 400 });
    }

    // 2. PDF REQUIREMENT: Max size 5 MB
    const MAX_SIZE = 5 * 1024 * 1024; // 5MB in bytes
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: 'File exceeds 5MB limit' }, { status: 400 });
    }

    // 3. PDF REQUIREMENT: Validate MIME type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: 'Invalid file type. Only JPG, PNG, and WebP are allowed.' }, { status: 400 });
    }

    // 4. Securely store the file outside the 'public' directory
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Create a unique filename
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1E9)}`;
    const ext = file.name.split('.').pop();
    const filename = `${uniqueSuffix}.${ext}`;

    // Save to an 'uploads' folder at the root of the project
    const uploadDir = path.join(process.cwd(), 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const filePath = path.join(uploadDir, filename);
    fs.writeFileSync(filePath, buffer);

    // 5. Save the metadata to the database
    const attachment = await prisma.attachment.create({
      data: {
        targetType,
        targetId,
        mimeType: file.type,
        sizeBytes: file.size,
        path: filename, // Just storing the filename, our serving route will handle the rest
      }
    });

    return NextResponse.json(attachment, { status: 201 });
  } catch (error) {
    console.error("UPLOAD ERROR:", error);
    return NextResponse.json({ error: 'Failed to upload file' }, { status: 500 });
  }
}