import { useMemo } from 'react'
import { readProfile } from './profile'
import { useRecord } from './useJournal'
export function useProfile() {
  const record = useRecord('cv-profile-v1')
  const profile = useMemo(() => readProfile(record.value), [record.value])
  return { ...record, profile }
}
