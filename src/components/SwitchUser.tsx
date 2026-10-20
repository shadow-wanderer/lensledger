import { useState } from 'react'
import { useApp } from '../state'
import { go } from '../router'
import { Button, Modal, TextInput } from '../ui'
import { ROLES } from '../types'
import { useToast } from '../toast'

export function SwitchUser({ onClose }: { onClose: () => void }) {
  const { members, me, switchUser } = useApp()
  const { toast } = useToast()
  const [picked, setPicked] = useState<string | null>(null)
  const [pin, setPin] = useState('')
  const target = members.find((m) => m.id === picked)

  async function attempt(id: string, p?: string) {
    const ok = await switchUser(id, p)
    if (ok) {
      toast('Switched user')
      onClose()
      go('/dashboard')
    } else toast('Wrong PIN', 'error')
  }

  return (
    <Modal title="Who is using the app?" onClose={onClose}>
      {!target ? (
        <ul className="divide-y divide-slate-100">
          {members
            .filter((m) => m.active)
            .map((m) => (
              <li key={m.id}>
                <button
                  className="flex w-full items-center justify-between py-3 text-left hover:bg-slate-50"
                  onClick={() => (m.pinHash ? setPicked(m.id) : void attempt(m.id))}
                >
                  <span>
                    <span className="font-medium">{m.name}</span>
                    <span className="ml-2 text-xs text-slate-500">{ROLES.find((r) => r.value === m.role)?.label}</span>
                  </span>
                  <span className="text-xs text-slate-400">{m.id === me?.id ? 'current' : m.pinHash ? '🔒 PIN' : ''}</span>
                </button>
              </li>
            ))}
        </ul>
      ) : (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            void attempt(target.id, pin)
          }}
        >
          <TextInput
            label={`PIN for ${target.name}`}
            type="password"
            inputMode="numeric"
            autoFocus
            value={pin}
            onChange={(e) => setPin(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button
              onClick={() => {
                setPicked(null)
                setPin('')
              }}
            >
              Back
            </Button>
            <Button variant="primary" type="submit">
              Unlock
            </Button>
          </div>
        </form>
      )}
    </Modal>
  )
}
