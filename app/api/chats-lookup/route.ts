import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { chats } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { getUserPermissionContext } from '@/lib/auth/permissions-guard';
import { checkRateLimit, getClientIp, RATE_LIMITS } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const limited = checkRateLimit(`chats-lookup:${getClientIp(req)}`, RATE_LIMITS.search);
  if (limited) return limited;

  try {
    const permCtx = await getUserPermissionContext();
    if (!permCtx) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const remoteJid = searchParams.get('remoteJid');

    if (!remoteJid || remoteJid.length > 100) {
      return NextResponse.json([]);
    }

    const matching = await db.query.chats.findMany({
      where: and(
        eq(chats.teamId, permCtx.teamId),
        eq(chats.remoteJid, remoteJid)
      ),
      with: {
        contact: {
          with: {
            funnelStage: { columns: { id: true, name: true, order: true, emoji: true } },
            assignedUser: { columns: { id: true, name: true, email: true } },
            assignedDepartment: { columns: { id: true, name: true } },
            contactTags: {
              with: {
                tag: { columns: { id: true, name: true, color: true } }
              }
            }
          }
        }
      }
    });

    const formatted = matching.map(chat => {
      if (!chat.contact) return chat;
      const contact = {
        ...chat.contact,
        tags: chat.contact.contactTags.map(ct => ct.tag),
      };
      // @ts-ignore
      delete contact.contactTags;
      return { ...chat, contact };
    });

    return NextResponse.json(formatted);
  } catch (error: any) {
    console.error('Error in chat lookup:', error.message);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
