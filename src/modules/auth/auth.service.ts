import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { Role } from '@prisma/client';
import { CustomLogger } from '../../infrastructure/logger/custom-logger.service';

@Injectable()
export class AuthService {
  private logger = new CustomLogger('AuthService');

  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
  ) {}

  async signup(email: string, password: string) {
    this.logger.log(`Signup attempt for email: ${email}`);

    const hash = await bcrypt.hash(password, 10);

    const user = await this.prisma.user.create({
      data: { email, password: hash },
    });

    this.logger.log(`User signed up successfully - userId: ${user.id}`);
    return this.issueTokens(user.id, user.role);
  }

  async login(email: string, password: string) {
    this.logger.log(`Login attempt for email: ${email}`);

    const user = await this.prisma.user.findUnique({ where: { email } });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      this.logger.warn(
        `Login failed - invalid credentials for email: ${email}`,
      );
      throw new UnauthorizedException('Invalid credentials');
    }

    this.logger.log(`User logged in successfully - userId: ${user.id}`);
    return this.issueTokens(user.id, user.role);
  }

  async refreshTokens(refreshToken: string) {
    this.logger.log('Refresh token attempt');

    try {
      const payload = this.jwt.verify<{ sub: number; role: string }>(
        refreshToken,
      );

      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
      });

      if (!user || user.refreshToken !== refreshToken) {
        this.logger.warn(`Refresh token invalid for userId: ${payload.sub}`);
        throw new UnauthorizedException('Invalid refresh token');
      }

      this.logger.log(`Tokens refreshed successfully for userId: ${user.id}`);
      return this.issueTokens(user.id, user.role);
    } catch (error: unknown) {
      this.logger.error(`Refresh token failed: ${(error as Error).message}`);
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async logout(userId: number) {
    this.logger.log(`Logout for userId: ${userId}`);

    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshToken: null },
    });

    this.logger.log(`User logged out successfully - userId: ${userId}`);
    return { message: 'Logged out' };
  }

  private async issueTokens(userId: number, role: Role) {
    const accessToken = this.jwt.sign(
      { sub: userId, role },
      { expiresIn: '15m' },
    );

    const refreshToken = this.jwt.sign({ sub: userId }, { expiresIn: '7d' });

    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshToken },
    });

    this.logger.log(`Tokens issued for userId: ${userId}`);
    return { accessToken, refreshToken };
  }
}
