import { createHash, randomUUID } from 'node:crypto';
import { purchaseTemplate } from './purchase-template';
import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { AuthResponse, JwtPayload, UserRole, UserStatus } from '@flowgate/shared-types';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Authenticates a tenant member using tenantSlug, email, and password.
   * Employs generic error responses to prevent tenant or user enumeration attacks.
   */
  async login(dto: LoginDto): Promise<AuthResponse> {
    const genericErrorMessage = 'Invalid credentials';

    const slug = dto.tenantSlug.toLowerCase().trim();
    const demo = slug === 'demo-acme-corp' || slug === 'demo-globex-ind';
    // Only the browser holds the 256-bit workspace credential. Its digest is not a login.
    if (slug.startsWith('visit-')) throw new UnauthorizedException(genericErrorMessage);
    const tenant = demo
      ? await this.workspace(slug, dto.email, dto.password)
      : await this.prisma.tenant.findUnique({ where: { slug } });
    if (!tenant || tenant.status !== 'ACTIVE') throw new UnauthorizedException(genericErrorMessage);

    // 2. Resolve user within the tenant by email
    const user = await this.prisma.user.findUnique({
      where: {
        tenant_user_email_unique: {
          tenantId: tenant.id,
          email: dto.email.toLowerCase().trim(),
        },
      },
    });

    if (!user || user.status !== 'ACTIVE') {
      // Do not reveal whether user exists or is inactive
      throw new UnauthorizedException(genericErrorMessage);
    }

    // 3. Verify password hash using bcrypt
    const isPasswordValid = demo || (await bcrypt.compare(dto.password, user.passwordHash));
    if (!isPasswordValid) {
      throw new UnauthorizedException(genericErrorMessage);
    }

    // 4. Construct trusted JWT claims
    const payload: JwtPayload = {
      sub: user.id,
      tenantId: tenant.id,
      email: user.email,
      role: user.role as UserRole,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    this.logger.log(`User ${user.email} successfully authenticated for tenant ${tenant.slug}`);

    return {
      accessToken,
      user: {
        id: user.id,
        tenantId: user.tenantId,
        email: user.email,
        name: user.name,
        role: user.role as UserRole,
        status: user.status as UserStatus,
      },
      tenant: {
        id: tenant.id,
        slug: tenant.slug,
        name: tenant.name,
        status: tenant.status,
        createdAt: tenant.createdAt.toISOString(),
      },
    };
  }

  private async workspace(org: string, email: string, key: string) {
    const acme = org === 'demo-acme-corp';
    const roles = acme
      ? ([
          ['Alice Vance', 'admin@acme.com', 'TENANT_ADMIN'],
          ['Bob Finance', 'finance@acme.com', 'APPROVER'],
          ['Linda Legal', 'legal@acme.com', 'APPROVER'],
          ['Charlie Dev', 'engineer@acme.com', 'REQUESTER'],
        ] as const)
      : ([['David Mercer', 'admin@globex.com', 'TENANT_ADMIN']] as const);
    if (!/^[0-9a-f]{64}$/.test(key) || !roles.some((r) => r[1] === email))
      throw new UnauthorizedException('Invalid credentials');
    const slug = 'visit-' + org.slice(5) + '-' + createHash('sha256').update(key).digest('hex');
    const existing = await this.prisma.tenant.findUnique({ where: { slug } });
    if (existing) return existing;
    const users = roles.map(([name, email, role]) => ({
      id: randomUUID(),
      name,
      email,
      role,
      passwordHash: '!',
    }));
    const configuration = acme
      ? (() => {
          const { flagNodes, flagEdges, flagSchema } = purchaseTemplate(
            users[0],
            users[1],
            users[2],
          );
          return {
            nodes: flagNodes,
            edges: flagEdges,
            inputSchema: flagSchema,
            triggerNode: flagNodes[0],
          };
        })()
      : {
          steps: [
            { stepOrder: 1, name: 'Management review', assigneeType: 'ROLE', role: 'TENANT_ADMIN' },
          ],
        };
    return this.prisma.tenant.upsert({
      where: { slug },
      update: {},
      create: {
        slug,
        name: acme ? 'Acme Corporation' : 'Globex Industries',
        users: { create: users },
        workflowDefinitions: {
          create: {
            name: acme ? 'Enterprise Capital Purchase' : 'Office purchase',
            status: 'ACTIVE',
            configuration,
          },
        },
      },
    });
  }

  /**
   * Returns authenticated user profile and tenant details.
   */
  async getProfile(userId: string, tenantId: string) {
    const user = await this.prisma.user.findUnique({
      where: {
        tenant_user_id_unique: {
          tenantId,
          id: userId,
        },
      },
      include: {
        tenant: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('User profile not found');
    }

    return {
      user: {
        id: user.id,
        tenantId: user.tenantId,
        email: user.email,
        name: user.name,
        role: user.role as UserRole,
        status: user.status as UserStatus,
        createdAt: user.createdAt.toISOString(),
      },
      tenant: {
        id: user.tenant.id,
        slug: user.tenant.slug,
        name: user.tenant.name,
        status: user.tenant.status,
        settings: user.tenant.settings,
        createdAt: user.tenant.createdAt.toISOString(),
      },
    };
  }
}
