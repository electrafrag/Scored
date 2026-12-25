import React from 'react';
import { useRouter } from 'expo-router';
import { Screen } from '@/ui/Screen';
import { ErrorCard } from '@/ui/Skeleton';

export default function NotFound() {
  const r = useRouter();
  return (
    <Screen title="Page not found" back>
      <ErrorCard message="This page does not exist. The link may be from an older version of Scored." action="Go to Home" onRetry={() => r.replace('/')} />
    </Screen>
  );
}
