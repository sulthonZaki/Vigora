import { useQuery } from '@tanstack/react-query';
import { Text } from 'react-native';
import { Action, useDashboardStyles } from '../../components/Dashboard';
import { checkHealth } from '../../services/api';

export function ServerCheck() {
  const s=useDashboardStyles();

  const { refetch, isFetching, error, data } = useQuery({
    queryKey: ['system', 'health'],
    queryFn: checkHealth,
    enabled: false,
    retry: false,
  });
  return <>
    <Action secondary icon="target" text={isFetching ? 'Memeriksa…' : 'Cek koneksi server'}
      onPress={() => { if (!isFetching) void refetch(); }} />
    {!isFetching && (error || data) ? (
      <Text accessibilityLiveRegion="polite" style={s.secondary}>
        {error?.message ?? 'API v1 dan database terhubung.'}
      </Text>
    ) : null}
  </>;
}
