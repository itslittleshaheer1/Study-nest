import type { Request, Response } from 'express';
import { prisma } from '../config/prisma.js';

export async function getHealthHandler(_req: Request, res: Response): Promise<void> {
  const timestamp = new Date().toISOString();

  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({
      status: 'ok',
      service: 'studynest-api',
      database: 'connected',
      timestamp,
    });
  } catch (error) {
    console.error(
      'Health check database probe failed:',
      error instanceof Error ? error.message : 'Unknown error',
    );
    res.status(503).json({
      status: 'degraded',
      service: 'studynest-api',
      database: 'disconnected',
      timestamp,
    });
  }
}
