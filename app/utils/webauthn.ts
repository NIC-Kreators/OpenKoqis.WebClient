/**
 * Browser WebAuthn (Passkey) helpers for converting server JSON options
 * to ArrayBuffer-based PublicKeyCredential options and serializing
 * assertions / attestations back to standard base64url JSON.
 */

export function base64UrlToBuffer(value: string): ArrayBuffer {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/')
  const padLen = (4 - (padded.length % 4)) % 4
  const base64 = padded + '='.repeat(padLen)
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes.buffer
}

export function bufferToBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]!)
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function unwrapPublicKeyOptions(raw: Record<string, unknown>): Record<string, unknown> {
  if (raw.publicKey && typeof raw.publicKey === 'object') {
    return raw.publicKey as Record<string, unknown>
  }
  return raw
}

function mapDescriptors(list: unknown): PublicKeyCredentialDescriptor[] | undefined {
  if (!Array.isArray(list)) return undefined
  return list.map((item: Record<string, unknown>) => ({
    ...item,
    type: (item.type as PublicKeyCredentialType) || 'public-key',
    id: typeof item.id === 'string' ? base64UrlToBuffer(item.id) : (item.id as BufferSource)
  }))
}

function parseRequestOptions(raw: Record<string, unknown>): PublicKeyCredentialRequestOptions {
  const pk = unwrapPublicKeyOptions(raw)
  const pkc = window.PublicKeyCredential as unknown as {
    parseRequestOptionsFromJSON?: (json: Record<string, unknown>) => PublicKeyCredentialRequestOptions
  }
  if (typeof pkc?.parseRequestOptionsFromJSON === 'function') {
    return pkc.parseRequestOptionsFromJSON(pk)
  }

  return {
    ...(pk as unknown as PublicKeyCredentialRequestOptions),
    challenge:
      typeof pk.challenge === 'string'
        ? base64UrlToBuffer(pk.challenge)
        : (pk.challenge as BufferSource),
    allowCredentials: mapDescriptors(pk.allowCredentials)
  }
}

function parseCreationOptions(raw: Record<string, unknown>): PublicKeyCredentialCreationOptions {
  const pk = unwrapPublicKeyOptions(raw)
  const pkc = window.PublicKeyCredential as unknown as {
    parseCreationOptionsFromJSON?: (json: Record<string, unknown>) => PublicKeyCredentialCreationOptions
  }
  if (typeof pkc?.parseCreationOptionsFromJSON === 'function') {
    return pkc.parseCreationOptionsFromJSON(pk)
  }

  const user = (pk.user ?? {}) as Record<string, unknown>
  return {
    ...(pk as unknown as PublicKeyCredentialCreationOptions),
    challenge:
      typeof pk.challenge === 'string'
        ? base64UrlToBuffer(pk.challenge)
        : (pk.challenge as BufferSource),
    user: {
      ...(user as unknown as PublicKeyCredentialUserEntity),
      id: typeof user.id === 'string' ? base64UrlToBuffer(user.id) : (user.id as BufferSource)
    },
    excludeCredentials: mapDescriptors(pk.excludeCredentials)
  }
}

function serializeAssertion(cred: PublicKeyCredential): Record<string, unknown> {
  const withToJson = cred as PublicKeyCredential & { toJSON?: () => Record<string, unknown> }
  if (typeof withToJson.toJSON === 'function') {
    return withToJson.toJSON()
  }

  const resp = cred.response as AuthenticatorAssertionResponse
  return {
    id: cred.id,
    rawId: bufferToBase64Url(cred.rawId),
    type: cred.type,
    authenticatorAttachment: cred.authenticatorAttachment ?? undefined,
    clientExtensionResults: cred.getClientExtensionResults(),
    response: {
      clientDataJSON: bufferToBase64Url(resp.clientDataJSON),
      authenticatorData: bufferToBase64Url(resp.authenticatorData),
      signature: bufferToBase64Url(resp.signature),
      userHandle: resp.userHandle ? bufferToBase64Url(resp.userHandle) : null
    }
  }
}

function serializeAttestation(cred: PublicKeyCredential): Record<string, unknown> {
  const withToJson = cred as PublicKeyCredential & { toJSON?: () => Record<string, unknown> }
  if (typeof withToJson.toJSON === 'function') {
    return withToJson.toJSON()
  }

  const resp = cred.response as AuthenticatorAttestationResponse
  return {
    id: cred.id,
    rawId: bufferToBase64Url(cred.rawId),
    type: cred.type,
    authenticatorAttachment: cred.authenticatorAttachment ?? undefined,
    clientExtensionResults: cred.getClientExtensionResults(),
    response: {
      clientDataJSON: bufferToBase64Url(resp.clientDataJSON),
      attestationObject: bufferToBase64Url(resp.attestationObject),
      transports: typeof resp.getTransports === 'function' ? resp.getTransports() : undefined
    }
  }
}

type TranslateFn = (key: string) => string

function mapWebAuthnError(err: unknown, fallback: string, translate?: TranslateFn): Error {
  const tr = (key: string, defaultText: string) => (translate ? translate(key) : defaultText)
  if (err instanceof DOMException) {
    if (err.name === 'NotAllowedError') {
      return new Error(tr('errors.webauthn.notAllowed', 'Операция Passkey отменена или истекло время ожидания.'))
    }
    if (err.name === 'InvalidStateError') {
      return new Error(tr('errors.webauthn.invalidState', 'Этот Passkey уже зарегистрирован на данном устройстве.'))
    }
    if (err.name === 'SecurityError') {
      return new Error(tr('errors.webauthn.security', 'Passkey недоступен на текущем домене или небезопасном соединении.'))
    }
  }
  return err instanceof Error ? err : new Error(fallback)
}

export function isWebAuthnSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.PublicKeyCredential !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    typeof navigator.credentials?.get === 'function' &&
    typeof navigator.credentials?.create === 'function'
  )
}

export async function getPasskeyAssertion(
  options: Record<string, unknown>,
  translate?: TranslateFn
): Promise<Record<string, unknown>> {
  const tr = (key: string, defaultText: string) => (translate ? translate(key) : defaultText)
  if (!isWebAuthnSupported()) {
    throw new Error(tr('errors.webauthn.unsupportedSignIn', 'Ваш браузер не поддерживает вход с помощью Passkey.'))
  }
  try {
    const publicKey = parseRequestOptions(options)
    const cred = (await navigator.credentials.get({ publicKey })) as PublicKeyCredential | null
    if (!cred) {
      throw new Error(tr('errors.webauthn.noAssertion', 'Не удалось получить подтверждение Passkey.'))
    }
    return serializeAssertion(cred)
  } catch (err: unknown) {
    throw mapWebAuthnError(err, tr('errors.webauthn.signInFailed', 'Не удалось выполнить вход с помощью Passkey.'), translate)
  }
}

export async function createPasskeyCredential(
  options: Record<string, unknown>,
  translate?: TranslateFn
): Promise<Record<string, unknown>> {
  const tr = (key: string, defaultText: string) => (translate ? translate(key) : defaultText)
  if (!isWebAuthnSupported()) {
    throw new Error(tr('errors.webauthn.unsupportedCreate', 'Ваш браузер не поддерживает создание Passkey.'))
  }
  try {
    const publicKey = parseCreationOptions(options)
    const cred = (await navigator.credentials.create({ publicKey })) as PublicKeyCredential | null
    if (!cred) {
      throw new Error(tr('errors.webauthn.noCredential', 'Не удалось создать Passkey.'))
    }
    return serializeAttestation(cred)
  } catch (err: unknown) {
    throw mapWebAuthnError(err, tr('errors.webauthn.registerFailed', 'Не удалось зарегистрировать Passkey.'), translate)
  }
}
