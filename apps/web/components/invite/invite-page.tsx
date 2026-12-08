'use client';

import { useTranslations } from 'next-intl';
import { QueryProvider } from '@/components/providers/query-provider';
import { useStoredOrgId } from '@/components/session/use-stored-org-id';
import { ErrorState } from '@/components/states/error-state';
import { Skeleton } from '@/components/states/skeleton';
import { useRouter } from '@/i18n/navigation';
import { ApiError } from '@/lib/api/api-error';
import { useAcceptInvite, useInvitePreview } from '@/lib/api/invites';
import { useApiErrorMessage } from '@/lib/api/use-api-error-message';
import { useMe } from '@/lib/api/use-me';
import { InviteActions } from './invite-actions';
import { InviteNotice } from './invite-notice';

const HOME_PATH = '/app';

function hasCode(error: unknown, code: string): boolean {
  return error instanceof ApiError && error.code === code;
}

type InvitePageProps = Readonly<{ token: string }>;

function InviteContent({ token }: InvitePageProps) {
  const t = useTranslations('Invite');
  const tErrors = useTranslations('Errors');
  const tRoles = useTranslations('Roles');
  const getMessage = useApiErrorMessage();
  const router = useRouter();
  const [, setStoredOrgId] = useStoredOrgId();
  const preview = useInvitePreview(token);
  const me = useMe();
  const accept = useAcceptInvite(token);

  const handleAccept = () =>
    accept.mutate(undefined, {
      onSuccess: ({ organization }) => {
        setStoredOrgId(organization.id);
        router.push(HOME_PATH);
      },
    });

  if (preview.isPending) {
    return <Skeleton />;
  }

  if (hasCode(preview.error, 'INVITE_INVALID') || hasCode(accept.error, 'INVITE_INVALID')) {
    return <InviteNotice title={t('invalidTitle')} message={tErrors('INVITE_INVALID')} />;
  }

  if (preview.isError) {
    return (
      <ErrorState message={getMessage(preview.error)} onRetry={() => void preview.refetch()} />
    );
  }

  const { organizationName, role, label } = preview.data;

  if (hasCode(accept.error, 'ALREADY_MEMBER')) {
    return (
      <InviteNotice
        title={t('alreadyMemberTitle')}
        message={t('alreadyMember', { organization: organizationName })}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          {t('title', { organization: organizationName })}
        </h1>
        <p className="text-muted-foreground text-sm">{t('role', { role: tRoles(role) })}</p>
        {label ? <p className="text-muted-foreground text-sm">{t('label', { label })}</p> : null}
      </header>
      <InviteActions
        token={token}
        email={me.data?.user.email}
        checkingSession={me.isPending}
        accepting={accept.isPending || accept.isSuccess}
        error={accept.error}
        onAccept={handleAccept}
      />
    </div>
  );
}

export function InvitePage({ token }: InvitePageProps) {
  return (
    <QueryProvider>
      <InviteContent token={token} />
    </QueryProvider>
  );
}
