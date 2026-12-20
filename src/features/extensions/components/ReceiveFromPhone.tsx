import qrcode from 'qrcode-generator';
import React, { useEffect, useEffectEvent, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { repositoryTransferModule } from '@/modules/repository-transfer/repositoryTransfer';
import {
  isSavedRepository,
  missingRepositories,
  useExtensionStore,
  type RepositoryPreview,
  type SavedRepository,
} from '@/stores/useExtensionStore';
import { sendToTvLink } from '@/utils/routes';

// The light border every QR code needs around it, in modules
const QUIET = 4;

/** A QR code's modules as one path, a row's neighbouring dark modules drawn as one run */
const qrPath = (value: string) => {
  const qr = qrcode(0, 'M');
  qr.addData(value);
  qr.make();
  const count = qr.getModuleCount();
  let path = '';
  for (let row = 0; row < count; row++) {
    let col = 0;
    while (col < count) {
      if (!qr.isDark(row, col)) {
        col++;
        continue;
      }
      let run = 1;
      while (col + run < count && qr.isDark(row, col + run)) run++;
      path += `M${col + QUIET} ${row + QUIET}h${run}v1h-${run}z`;
      col += run;
    }
  }
  return { path, total: count + QUIET * 2 };
};

/** A QR code, dark on light whatever the theme (not every scanner reads one the other way round) */
const QrCode = ({ value, size }: { value: string; size: number }) => {
  const { path, total } = qrPath(value);
  // A whole number of points per module, so the modules meet without seams
  const cell = Math.max(1, Math.floor(size / total));
  return (
    <Svg width={cell * total} height={cell * total} viewBox={`0 0 ${total} ${total}`}>
      <Rect width={total} height={total} rx={2} fill="#ffffff" />
      <Path d={path} fill="#000000" />
    </Svg>
  );
};

/** What a phone sent, checked: the repositories to offer, and a line for each that couldn't be */
export type Received = { previews: RepositoryPreview[]; failed: string[] };

const messageOf = (failure: unknown) => (failure instanceof Error ? failure.message : String(failure));

/** Checks what a phone sent: each repository this TV doesn't have, fetched and verified with the keys the phone pinned */
const checkReceived = async (body: string): Promise<Received> => {
  let sent: unknown;
  try {
    sent = JSON.parse(body);
  } catch {
    return { previews: [], failed: ["What the phone sent isn't readable"] };
  }
  const list =
    typeof sent === 'object' && sent !== null && Array.isArray((sent as { repositories?: unknown }).repositories)
      ? ((sent as { repositories: unknown[] }).repositories.filter(isSavedRepository) as SavedRepository[])
      : [];
  const previews: RepositoryPreview[] = [];
  const failed: string[] = [];
  for (const { url, name, keys } of missingRepositories(list)) {
    try {
      previews.push(await useExtensionStore.getState().previewRepository(url, keys));
    } catch (failure) {
      failed.push(`${name ?? url}: ${messageOf(failure)}`);
    }
  }
  return { previews, failed };
};

/**
 * The TV's side of a phone sending its repositories: a QR code holding this TV's address on the network and a code
 * made for this screen, scanned with the phone's camera. What arrives is checked here, then handed to `onReceived`
 * for the screen to show and add, as a typed link is. Renders nothing on a binary without the module.
 */
export const ReceiveFromPhone = ({
  size,
  beside,
  onReceived,
}: {
  size: number;
  /** The words beside the code rather than under it, where height is short (Settings' panel) */
  beside?: boolean;
  onReceived: (received: Received) => void;
}) => {
  const theme = useCurrentTheme();
  const [listening, setListening] = useState<{ address: string; code: string } | null>(null);
  const link = listening && sendToTvLink(listening.address, listening.code);
  const [checking, setChecking] = useState(false);
  const [note, setNote] = useState<{ text: string; failed: boolean } | null>(null);

  const receive = async (body: string) => {
    setChecking(true);
    setNote(null);
    const received = await checkReceived(body);
    setChecking(false);
    if (received.previews.length) onReceived(received);
    else if (received.failed.length) setNote({ text: received.failed.join('\n'), failed: true });
    else setNote({ text: 'This TV already has every repository your phone sent.', failed: false });
  };

  const onBody = useEffectEvent((body: string) => void receive(body));

  // The server lives as long as the code is on screen: a native server and its events, outside React
  useEffect(() => {
    if (!repositoryTransferModule) return;
    let live = true;
    const subscription = repositoryTransferModule.addListener('onReceive', ({ body, code }) => {
      if (!live) return;
      // The code just used is spent: the QR code shows the next one
      setListening((current) => current && { ...current, code });
      onBody(body);
    });
    repositoryTransferModule
      .start()
      .then((started) => live && setListening(started))
      .catch((failure) => console.warn('Repository transfer failed to start:', failure));
    return () => {
      live = false;
      subscription.remove();
      repositoryTransferModule?.stop();
    };
  }, []);

  if (!repositoryTransferModule) return null;
  const centred = !beside;
  const text = centred ? 'text-center' : '';
  return (
    <View testID="repositories-receive" className={beside ? 'flex-row items-center gap-4' : 'items-center gap-3'}>
      <View testID="repositories-receive-qr" accessibilityLabel="QR code to send repositories from your phone">
        {link ? (
          <QrCode value={link} size={size} />
        ) : (
          <View style={{ width: size, height: size }} className="items-center justify-center rounded-2xl bg-surface">
            <ActivityIndicator color={theme.accent} />
          </View>
        )}
      </View>
      <View className={beside ? 'flex-1 gap-1.5' : 'items-center gap-3'}>
        <Text className={`${text} text-lg font-semibold text-foreground`}>Send from your phone</Text>
        <Text
          className={`${text} text-base leading-6 text-muted`}
          style={centred ? { maxWidth: size + 48 } : undefined}>
          {checking
            ? 'Checking what your phone sent…'
            : "Scan this with your phone's camera: uwumi opens and sends the repositories it has. Both need the same Wi-Fi."}
        </Text>
        {!!note && (
          <Text
            testID="repositories-receive-note"
            className={`${text} text-base ${note.failed ? 'text-danger' : 'text-muted'}`}
            style={centred ? { maxWidth: size + 48 } : undefined}>
            {note.text}
          </Text>
        )}
      </View>
    </View>
  );
};
