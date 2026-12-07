import { Redirect } from 'expo-router';
import { addRepositoryHref, useRepositoriesParams } from '@/utils/routes';

/** `uwumi://add-repo?url=…`: a repository's own page links here to offer it, and the app still asks before adding it */
export default function AddRepositoryLink() {
  const { url } = useRepositoriesParams();
  return <Redirect href={addRepositoryHref(typeof url === 'string' ? url : undefined)} />;
}
