import type { ReactNode } from 'react'
import { photos } from '../assets/photos'

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className="auth">
      <section className="auth__card">
        <img className="auth__photo" src={photos.authCamera} alt="" />
        <div className="auth__body">{children}</div>
      </section>
    </main>
  )
}
