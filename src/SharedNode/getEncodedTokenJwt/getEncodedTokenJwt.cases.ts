import type {
  GetEncodedTokenJwtOptionsType,
  GetEncodedTokenJwtParamsType,
  GetEncodedTokenJwtResType,
} from './getEncodedTokenJwt'

export type GetEncodedTokenJwtCaseType = {
  index?: number
  description: string
  params: GetEncodedTokenJwtParamsType
  options?: GetEncodedTokenJwtOptionsType
  paramsWithAssignedDate?: { timestamp: number }
  expected: GetEncodedTokenJwtResType
  expectedError?: string
}

export const getEncodedTokenJwtCases: GetEncodedTokenJwtCaseType[] = [
  {
    index: 0,
    description: 'basic test getEncodedTokenJwt',
    params: {
      payload: {
        sub: 'user_123', // subject: the user's ID
        email: 'igor@example.com',
        role: 'admin',
      },
    } as GetEncodedTokenJwtParamsType,
    options: {},
    expected: '' as GetEncodedTokenJwtResType,
  },
]
