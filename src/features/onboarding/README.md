# onboarding

First-launch setup, route `app/onboarding.tsx`: a protected route until it's finished or skipped (`stores/useOnboardingStore.ts`). Phones page through `components/Onboarding.tsx`, a swiped pager under the illustration; TV through `components/OnboardingTV.tsx` (Welcome, Add a repository, Pick extensions, Done), beside the illustration or, on the repository step, the QR code a phone sends to.

- `OnboardingPage.tsx`: the page frame, the Welcome and Done pages both pagers show, `useSetupPosition` and `useSetupFlow`. The `flow` every page takes moves setup along and holds what pages share: the repository being added (`useAddRepository`, which TV's QR code adds to too) and the extensions ticked (`useExtensionPicks`). The illustration's state is worked out from those and the saved settings; pages set only their own step (restore, backup choice).
- One file per page otherwise: `RestorePage`, `RepositoryPage`, `ExtensionsPage`, `PreferencesPages` (preferences, Keep it safe, the network fix).
- `OnboardingArt.tsx` and `artwork.tsx`: the illustration, one scene per page. `hooks/useTmdbBlocked.ts` decides whether the network page joins.
