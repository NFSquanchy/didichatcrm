import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { chats, departmentMembers, contacts, contactTags } from '@/lib/db/schema';
import { eq, desc, and, isNotNull, or, lt, sql, ilike, inArray, gt } from 'drizzle-orm';
import { getUserPermissionContext } from '@/lib/auth/permissions-guard';

export const dynamic = 'force-dynamic';

const DEFAULT_LIMIT = 30;
const MAX_LIMIT = 100;
const KANBAN_DEFAULT_LIMIT = 20;

function parseCursor(cursor: string | null): { timestamp: Date; id: number } | null {
  if (!cursor) return null;
  const [timestampStr, idStr] = cursor.split('_');
  const timestamp = new Date(parseInt(timestampStr, 10));
  const id = parseInt(idStr, 10);
  if (isNaN(timestamp.getTime()) || isNaN(id)) return null;
  return { timestamp, id };
}

function buildCursor(chat: { lastMessageTimestamp: Date | null; id: number }): string | null {
  if (!chat.lastMessageTimestamp) return null;
  return `${chat.lastMessageTimestamp.getTime()}_${chat.id}`;
}

export async function GET(req: NextRequest) {
  try {
    const permCtx = await getUserPermissionContext();
    if (!permCtx) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const scope = searchParams.get('scope');
    const cursor = parseCursor(searchParams.get('cursor'));
    const limitParam = parseInt(searchParams.get('limit') || '0', 10);
    const limit = Math.min(
      limitParam > 0 ? limitParam : (scope === 'kanban' ? KANBAN_DEFAULT_LIMIT : DEFAULT_LIMIT),
      MAX_LIMIT
    );

    const search = searchParams.get('search')?.trim() || '';
    const instanceId = searchParams.get('instanceId');
    const funnelStageId = searchParams.get('funnelStageId');
    const tagId = searchParams.get('tagId');
    const agentId = searchParams.get('agentId');
    const departmentId = searchParams.get('departmentId');
    const tab = searchParams.get('tab');

    const whereConditions = [eq(chats.teamId, permCtx.teamId)];

    if (scope !== 'kanban') {
      whereConditions.push(isNotNull(chats.lastMessageTimestamp));
    }

    if (cursor) {
      whereConditions.push(
        or(
          lt(chats.lastMessageTimestamp, cursor.timestamp),
          and(
            eq(chats.lastMessageTimestamp, cursor.timestamp),
            lt(chats.id, cursor.id)
          )
        )!
      );
    }

    if (instanceId) {
      whereConditions.push(eq(chats.instanceId, parseInt(instanceId, 10)));
    }

    if (tab === 'unread') {
      whereConditions.push(gt(chats.unreadCount, 0));
    }

    if (search) {
      const searchPattern = `%${search}%`;
      whereConditions.push(
        or(
          ilike(chats.name, searchPattern),
          ilike(chats.pushName, searchPattern),
          ilike(chats.remoteJid, searchPattern),
          sql`EXISTS (SELECT 1 FROM contacts WHERE contacts.chat_id = chats.id AND contacts.name ILIKE ${searchPattern})`
        )!
      );
    }

    if (funnelStageId === 'null' || funnelStageId === '0') {
      whereConditions.push(
        sql`EXISTS (SELECT 1 FROM contacts WHERE contacts.chat_id = chats.id AND contacts.funnel_stage_id IS NULL)`
      );
    } else if (funnelStageId) {
      whereConditions.push(
        sql`EXISTS (SELECT 1 FROM contacts WHERE contacts.chat_id = chats.id AND contacts.funnel_stage_id = ${parseInt(funnelStageId, 10)})`
      );
    }

    if (agentId) {
      whereConditions.push(
        sql`EXISTS (SELECT 1 FROM contacts WHERE contacts.chat_id = chats.id AND contacts.assigned_user_id = ${parseInt(agentId, 10)})`
      );
    }

    if (departmentId) {
      whereConditions.push(
        sql`EXISTS (SELECT 1 FROM contacts WHERE contacts.chat_id = chats.id AND contacts.assigned_department_id = ${parseInt(departmentId, 10)})`
      );
    }

    if (tagId) {
      whereConditions.push(
        sql`EXISTS (SELECT 1 FROM contacts c JOIN contact_tags ct ON ct.contact_id = c.id WHERE c.chat_id = chats.id AND ct.tag_id = ${parseInt(tagId, 10)})`
      );
    }

    if (!permCtx.canSeeAllChats) {
      if (permCtx.chatVisibility === 'department') {
        const userDepts = await db.query.departmentMembers.findMany({
          where: eq(departmentMembers.userId, permCtx.userId),
          columns: { departmentId: true },
        });
        const deptIds = userDepts.map(d => d.departmentId);

        if (deptIds.length > 0) {
          whereConditions.push(
            sql`EXISTS (SELECT 1 FROM contacts WHERE contacts.chat_id = chats.id AND (contacts.assigned_user_id = ${permCtx.userId} OR contacts.assigned_department_id IN (${sql.join(deptIds.map(id => sql`${id}`), sql`, `)})))`
          );
        } else {
          whereConditions.push(
            sql`EXISTS (SELECT 1 FROM contacts WHERE contacts.chat_id = chats.id AND contacts.assigned_user_id = ${permCtx.userId})`
          );
        }
      } else {
        whereConditions.push(
          sql`EXISTS (SELECT 1 FROM contacts WHERE contacts.chat_id = chats.id AND contacts.assigned_user_id = ${permCtx.userId})`
        );
      }
    }

    const teamChats = await db.query.chats.findMany({
      where: and(...whereConditions),
      orderBy: [desc(chats.lastMessageTimestamp), desc(chats.id)],
      limit: limit + 1,
      with: {
        contact: {
          columns: {
            id: true,
            name: true,
            notes: true,
            showTimeInStage: true,
            assignedDepartmentId: true,
          },
          with: {
            funnelStage: {
              columns: { id: true, name: true, order: true, emoji: true }
            },
            assignedUser: {
              columns: { id: true, name: true, email: true }
            },
            assignedDepartment: {
              columns: { id: true, name: true }
            },
            contactTags: {
              with: {
                tag: {
                  columns: { id: true, name: true, color: true }
                }
              }
            }
          }
        }
      }
    });

    const hasMore = teamChats.length > limit;
    const pageChats = hasMore ? teamChats.slice(0, limit) : teamChats;
    const nextCursor = hasMore ? buildCursor(pageChats[pageChats.length - 1]) : null;

    const formattedChats = pageChats.map((chat) => {
      const contact = chat.contact;
      if (!contact) return chat;

      const formattedContact = {
        ...contact,
        tags: contact.contactTags.map((ct) => ct.tag),
      };
      // @ts-ignore
      delete formattedContact.contactTags;

      return { ...chat, contact: formattedContact };
    });

    return NextResponse.json({
      chats: formattedChats,
      nextCursor,
      hasMore,
    });

  } catch (error: any) {
    console.error('Error fetching chats:', error.message);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
