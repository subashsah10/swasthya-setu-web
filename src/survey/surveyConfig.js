export const surveyIntro = {
  title: 'Your responses are anonymous',
  duration: 'About 2-3 minutes',
  startLabel: 'Start',
}

export const surveyDone = {
  title: 'Thank you',
  referenceLabel: 'Reference code',
  anotherLabel: 'Submit another response',
}

export const branchingRules = {
  careOutcome: {
    neededCare: true,
  },
  barriers: {
    neededCare: true,
    careOutcome: ['DELAYED', 'NOT_RECEIVED'],
  },
}

export const surveyQuestions = [
  {
    id: 'locality',
    label: 'Locality',
    type: 'locality',
    required: true,
  },
  {
    id: 'neededCare',
    label: 'In the last 3 months, did you or anyone in your household need healthcare?',
    type: 'radio',
    required: true,
    options: [
      { label: 'Yes', value: true },
      { label: 'No', value: false },
    ],
  },
  {
    id: 'careOutcome',
    label: 'Were you able to receive healthcare when it was needed?',
    type: 'radio',
    required: true,
    options: [
      { label: 'Yes, on time', value: 'ON_TIME' },
      { label: 'Yes, but after a delay', value: 'DELAYED' },
      { label: 'No, healthcare was not received', value: 'NOT_RECEIVED' },
    ],
  },
  {
    id: 'barriers',
    label: 'What difficulties did you face?',
    type: 'multiselect',
    required: true,
    maxSelections: 8,
    options: [
      { label: 'High treatment or consultation cost', value: 'COST' },
      { label: 'Long distance to a healthcare facility', value: 'DISTANCE' },
      { label: 'Transportation difficulties', value: 'TRANSPORT' },
      { label: 'No nearby hospital or health centre', value: 'NO_FACILITY' },
      { label: 'Long waiting time', value: 'LONG_WAIT' },
      { label: 'Lack of information about healthcare services', value: 'DONT_KNOW_WHERE' },
      { label: 'Language difficulties', value: 'LANGUAGE' },
      { label: 'Fear or social stigma', value: 'FEAR_STIGMA' },
      { label: 'Other', value: 'OTHER' },
    ],
  },
  {
    id: 'travelTimeBand',
    label: 'How long does it take to reach the nearest healthcare facility?',
    type: 'radio',
    optional: true,
    options: [
      { label: 'Less than 15 minutes', value: 'UNDER_15' },
      { label: '15-30 minutes', value: 'FROM_15_TO_30' },
      { label: '31-60 minutes', value: 'FROM_31_TO_60' },
      { label: 'More than 60 minutes', value: 'OVER_60' },
      { label: "I don't know", value: 'UNKNOWN' },
    ],
  },
  {
    id: 'nearbyFacilities',
    label: 'What healthcare facilities are available near your locality?',
    type: 'multiselect',
    optional: true,
    options: [
      { label: 'Government hospital', value: 'GOVERNMENT_HOSPITAL' },
      { label: 'Primary Health Centre (PHC)', value: 'PHC' },
      { label: 'Community Health Centre (CHC)', value: 'CHC' },
      { label: 'Private hospital or clinic', value: 'PRIVATE_HOSPITAL_CLINIC' },
      { label: 'None nearby', value: 'NONE_NEARBY' },
      { label: 'Not sure', value: 'NOT_SURE' },
    ],
    exclusiveOptions: ['NONE_NEARBY', 'NOT_SURE'],
  },
  {
    id: 'supportPreference',
    label: 'What healthcare support would be most helpful in your locality?',
    type: 'radio',
    optional: true,
    options: [
      { label: 'Free health check-up camps', value: 'FREE_CHECKUP_CAMPS' },
      { label: 'Affordable medicines', value: 'AFFORDABLE_MEDICINES' },
      { label: 'Mobile medical camps', value: 'MOBILE_MEDICAL_CAMPS' },
      { label: 'More nearby healthcare centres', value: 'MORE_NEARBY_CENTRES' },
      { label: 'Awareness and health education programs', value: 'AWARENESS_PROGRAMS' },
      { label: 'Better transportation facilities', value: 'BETTER_TRANSPORT' },
      { label: 'Other', value: 'OTHER' },
    ],
  },
  {
    id: 'knowsFreeServices',
    label: 'Do you know where to find affordable or free healthcare services in your area?',
    type: 'radio',
    optional: true,
    options: [
      { label: 'Yes', value: 'YES' },
      { label: 'No', value: 'NO' },
      { label: 'Not sure', value: 'NOT_SURE' },
    ],
  },
  {
    id: 'feedback',
    label: 'Any additional suggestions to improve healthcare in your locality?',
    type: 'textarea',
    optional: true,
    helperText: 'Please do not include names or phone numbers.',
    maxLength: 1000,
  },
]
