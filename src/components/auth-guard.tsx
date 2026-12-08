"use client"

import { ReactNode, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { AuthState, ClientState, useTurnkey } from "@turnkey/react-wallet-kit"
import { Loader } from "lucide-react"

// On a page load `authState` starts as "unauthenticated" until the client has
// restored the stored session (and completed any OAuth redirect), so the guards
// only decide once the client is ready (or failed to initialize). Latched after
// the first initialization: a Config Panel change re-initializes the client,
// and that shouldn't swap the page for the loader.
function useClientInitialized() {
  const { clientState } = useTurnkey()
  const settled =
    clientState === ClientState.Ready || clientState === ClientState.Error
  const [initialized, setInitialized] = useState(settled)
  if (settled && !initialized) setInitialized(true)
  return initialized || settled
}

// Shown while a guard is waiting or redirecting, so a page load is one steady
// loading state rather than a blank screen or a flash of the wrong page.
function PageLoader() {
  return (
    <div className="flex h-screen items-center justify-center">
      <Loader className="text-muted-foreground h-6 w-6 animate-spin" />
    </div>
  )
}

// Protects authenticated routes: send unauthenticated users to the landing page.
// `authState` is derived from `session` in an effect and can trail it by a
// render, so a live session also counts as signed in.
export default function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter()
  const { authState, session } = useTurnkey()
  const initialized = useClientInitialized()

  useEffect(() => {
    if (!initialized || authState !== AuthState.Unauthenticated) return
    const hasLiveSession = !!session && session.expiry * 1000 > Date.now()
    if (!hasLiveSession) {
      router.replace("/")
    }
  }, [initialized, authState, session, router])

  if (!initialized || authState !== AuthState.Authenticated) {
    return <PageLoader />
  }

  return <>{children}</>
}

// Protects the landing page: send authenticated users to the dashboard.
export function InverseAuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter()
  const { authState } = useTurnkey()
  const initialized = useClientInitialized()

  useEffect(() => {
    if (initialized && authState === AuthState.Authenticated) {
      router.replace("/dashboard")
    }
  }, [initialized, authState, router])

  if (!initialized || authState === AuthState.Authenticated) {
    return <PageLoader />
  }

  return <>{children}</>
}
