import { strings } from '../strings.js'

export function validateOutcome(form) {
  if (form.attendees === '' || !Number.isInteger(Number(form.attendees)) || Number(form.attendees) < 0) {
    return { error: strings.camps.attendeesValidation }
  }
  if (form.referrals !== '' && (!Number.isInteger(Number(form.referrals)) || Number(form.referrals) < 0)) {
    return { error: strings.camps.referralsValidation }
  }
  if (form.servicesDelivered.length > 500 || form.notes.length > 1000) {
    return { error: strings.camps.textValidation }
  }
  return {
    error: '',
    payload: {
      attendees: Number(form.attendees),
      ...(form.referrals === '' ? {} : { referrals: Number(form.referrals) }),
      ...(form.servicesDelivered ? { servicesDelivered: form.servicesDelivered } : {}),
      ...(form.notes ? { notes: form.notes } : {}),
    },
  }
}

export function campTypePayload(form) {
  const { campType, ...rest } = form
  return campType ? { ...rest, campType } : rest
}
