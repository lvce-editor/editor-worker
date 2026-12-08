import type { EditorStatus } from '../EditorStatus/EditorStatus.ts'

interface StatusRpc {
  invoke(method: string, ...args: readonly any[]): Promise<any>
}

interface Delivery {
  // Last status delivered per application.
  readonly baselines: Map<string | undefined, EditorStatus | undefined>
  disposed: boolean
  // Latest undelivered status per application, ordered from least to most recently updated.
  readonly pending: Map<string | undefined, EditorStatus | undefined>
  readonly rpc: StatusRpc
  running: Promise<void> | undefined
  supportsApplications: boolean | undefined
  supportsDeltas: boolean | undefined
}

const deliveries = new Map<number, Delivery>()

const getDelta = (previous: EditorStatus, next: EditorStatus): Partial<EditorStatus> => {
  return Object.fromEntries(Object.entries(next).filter(([key, value]) => previous[key as keyof EditorStatus] !== value))
}

const supports = async (rpc: StatusRpc, method: string): Promise<boolean> => {
  try {
    return (await rpc.invoke(method)) === true
  } catch {
    return false
  }
}

const detectCapabilities = async (delivery: Delivery): Promise<void> => {
  if (delivery.supportsDeltas === undefined) {
    delivery.supportsDeltas = await supports(delivery.rpc, 'StatusBar.supportsEditorStatusDeltas')
  }
  if (delivery.supportsApplications === undefined && !delivery.disposed) {
    delivery.supportsApplications = await supports(delivery.rpc, 'StatusBar.supportsApplicationEditorStatus')
  }
}

const takePending = (delivery: Delivery): [string | undefined, EditorStatus | undefined] => {
  const entries = [...delivery.pending]
  if (delivery.supportsApplications) {
    const [applicationId, status] = entries[0]
    delivery.pending.delete(applicationId)
    return [applicationId, status]
  }
  // Older status bar workers keep a single status for all applications: only the latest update matters.
  delivery.pending.clear()
  const [, status] = entries.at(-1)!
  return [undefined, status]
}

const deliver = async (delivery: Delivery, applicationId: string | undefined, update: Partial<EditorStatus> | undefined): Promise<void> => {
  if (delivery.supportsApplications) {
    await delivery.rpc.invoke('StatusBar.handleEditorStatusChanged', update, applicationId)
  } else {
    await delivery.rpc.invoke('StatusBar.handleEditorStatusChanged', update)
  }
}

const flush = async (delivery: Delivery): Promise<void> => {
  while (delivery.pending.size > 0 && !delivery.disposed) {
    if (delivery.supportsDeltas === undefined || delivery.supportsApplications === undefined) {
      await detectCapabilities(delivery)
      if (delivery.disposed) {
        return
      }
    }
    const [applicationId, status] = takePending(delivery)
    const hasBaseline = delivery.baselines.has(applicationId)
    const baseline = delivery.baselines.get(applicationId)
    let update: Partial<EditorStatus> | undefined = status
    if (hasBaseline) {
      if (!status && !baseline) {
        continue
      }
      if (status && baseline) {
        const delta = getDelta(baseline, status)
        if (Object.keys(delta).length === 0) {
          continue
        }
        if (delivery.supportsDeltas) {
          update = delta
        }
      }
    }
    try {
      await deliver(delivery, applicationId, update)
      if (status === undefined && applicationId !== undefined) {
        // Avoid retaining entries for closed applications; a later clear is harmless.
        delivery.baselines.delete(applicationId)
      } else {
        delivery.baselines.set(applicationId, status)
      }
    } catch (error) {
      delivery.baselines.delete(applicationId)
      console.warn('Failed to deliver editor status:', error)
    }
  }
}

const run = async (delivery: Delivery): Promise<void> => {
  try {
    await flush(delivery)
  } finally {
    delivery.running = undefined
  }
  // An update can arrive after flush returns but before this continuation runs.
  if (delivery.pending.size > 0 && !delivery.disposed) {
    await start(delivery)
  }
}

const start = (delivery: Delivery): Promise<void> => {
  delivery.running = run(delivery)
  return delivery.running
}

export const dispose = (rpcId: number): void => {
  const delivery = deliveries.get(rpcId)
  if (!delivery) {
    return
  }

  delivery.disposed = true
  deliveries.delete(rpcId)
}

export const clear = (): void => {
  for (const rpcId of deliveries.keys()) {
    dispose(rpcId)
  }
}

export const send = (rpcId: number, rpc: StatusRpc, status: EditorStatus | undefined, applicationId?: string): Promise<void> => {
  let delivery = deliveries.get(rpcId)
  if (!delivery || delivery.rpc !== rpc) {
    dispose(rpcId)
    delivery = {
      baselines: new Map(),
      disposed: false,
      pending: new Map(),
      rpc,
      running: undefined,
      supportsApplications: undefined,
      supportsDeltas: undefined,
    }
    deliveries.set(rpcId, delivery)
  }
  delivery.pending.delete(applicationId)
  delivery.pending.set(applicationId, status)
  return delivery.running || start(delivery)
}
