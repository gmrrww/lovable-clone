import { NextRequest, NextResponse } from 'next/server';
import { v0 } from 'v0-sdk';

export async function POST(request: NextRequest) {
  try {
    const { message, chatId } = await request.json();

    if (!message) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 },
      );
    }

    let chat;

    if (chatId) {
      // Continue existing chat
      chat = await v0.chats.sendMessage({
        chatId: chatId,
        message,
      });
    } else {
      // Create new chat with enhanced configuration
      chat = await v0.chats.create({
        message,
        modelConfiguration: {
          modelId: 'v0-1.5-lg', // Use the largest model for best results
          imageGenerations: true,
          thinking: true, // Enable reasoning display
        },
        system: 'You are an expert frontend developer. Create modern, responsive, and accessible React components using Tailwind CSS. Focus on clean design, proper TypeScript typing, and best practices.',
      });
    }

    // Type assertion for v0 SDK response
    const chatResponse = chat as { id: string; demo: string };
    
    return NextResponse.json({
      id: chatResponse.id,
      demo: chatResponse.demo,
    });
  } catch (error) {
    console.error('V0 API Error:', error);
    
    // Provide more detailed error information
    let errorMessage = 'Failed to process request';
    let statusCode = 500;
    
    if (error instanceof Error) {
      if (error.message.includes('API key')) {
        errorMessage = 'Invalid or missing V0_API_KEY. Please check your environment variables.';
        statusCode = 401;
      } else if (error.message.includes('rate limit')) {
        errorMessage = 'Rate limit exceeded. Please try again later.';
        statusCode = 429;
      } else {
        errorMessage = error.message;
      }
    }
    
    return NextResponse.json(
      { error: errorMessage },
      { status: statusCode },
    );
  }
}