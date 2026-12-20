import { Redirect } from 'expo-router';
import { sendToTvHref, useRepositoriesParams } from '@/utils/routes';

/** `uwumi://send-to-tv?to=…&code=…` (or the website's link): a TV's QR code, opening the Send to your TV sheet */
export default function SendToTvLink() {
  const { to, code } = useRepositoriesParams();
  return (
    <Redirect
      href={sendToTvHref(typeof to === 'string' ? to : undefined, typeof code === 'string' ? code : undefined)}
    />
  );
}
