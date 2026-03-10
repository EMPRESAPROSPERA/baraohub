import { ExecutionContext, createParamDecorator } from '@nestjs/common';

export const UserPayload = createParamDecorator(
  (data: string, ctx: ExecutionContext): unknown => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user as Record<string, unknown> | undefined;

    return data ? user?.[data] : user;
  },
);
