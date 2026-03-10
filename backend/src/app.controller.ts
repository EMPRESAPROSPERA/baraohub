import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { AppService } from './app.service';
import { AuthGuard } from '@nestjs/passport';

interface RequestWithUser {
  user?: unknown;
}

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @UseGuards(AuthGuard('jwt'))
  @Get('protected')
  getProtected(@Req() req: RequestWithUser): unknown {
    return { message: 'Authenticated', user: req.user };
  }
}
