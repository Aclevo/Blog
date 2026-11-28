import { createStore } from './storage'

/** The details a reader typed into the sample download form, so the next one is one click.
    The form gates nothing: the file is public (see components/Resource.tsx). */
export interface Lead {
  name: string
  email: string
  role: string
}
export const leadStore = createStore<Lead | null>('lead', null)

/** Resource ids this browser has downloaded. */
export const downloadedStore = createStore<string[]>('downloaded', [])
