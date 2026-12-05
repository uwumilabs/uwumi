import { requireOptionalNativeModule } from 'expo';

interface DnsSessionsModule {
  route: (hostsJson: string) => Promise<void>;
}

/**
 * iOS only (DnsSessionsModule.swift beside this file): puts react-native-nitro-dns's URLProtocol in expo's fetch and
 * expo-image's downloader, and sets the hosts it takes. Android's OkHttp hook needs none. Missing from builds made
 * before it, which an OTA bundle can still run on.
 */
export const dnsSessionsModule = requireOptionalNativeModule<DnsSessionsModule>('DnsSessionsModule');
