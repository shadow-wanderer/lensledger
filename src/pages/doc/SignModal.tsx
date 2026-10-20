import { useState } from 'react'
import { signContract } from '../../db/accounting'
import { useToast } from '../../toast'
import { Button, Modal, TextInput } from '../../ui'
import { SignaturePad } from './SignaturePad'
import type { Client, Doc } from '../../types'

export function SignModal({ doc, client, onClose }: { doc: Doc; client?: Client; onClose: () => void }) {
  const { run } = useToast()
  const [name, setName] = useState(client?.name ?? '')
  const [sig, setSig] = useState('')
  const [agree, setAgree] = useState(false)

  return (
    <Modal title={`Sign contract ${doc.number}`} onClose={onClose}>
      <div className="space-y-3">
        <p className="text-sm text-slate-600">Hand the device to the signer. By signing they agree to the contract text shown on the page.</p>
        <TextInput label="Full name of signer" value={name} onChange={(e) => setName(e.target.value)} />
        <SignaturePad onChange={setSig} />
        <label className="flex items-start gap-2 text-sm text-slate-700">
          <input type="checkbox" className="mt-1" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
          I have read and agree to the terms of this contract and consent to sign electronically.
        </label>
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            disabled={!agree || !name.trim() || !sig}
            onClick={async () => {
              const ok = await run(async () => { await signContract(doc.id, name, sig); return true }, 'Contract signed')
              if (ok) onClose()
            }}
          >
            Sign contract
          </Button>
        </div>
      </div>
    </Modal>
  )
}
