import jwt, { Algorithm, JwtPayload } from 'jsonwebtoken'
import { FuncModeEnumType, withTryCatchFinallyWrapper } from 'yourails_common'
import 'dotenv/config'
import fs from 'node:fs'
import dotenv from 'dotenv'
import { consoler } from '../consoler'

/**
 * @prompt Context: Unit tests typescript challenge
           Question: Suggest unit test data to test the function with the description below
           Format: Follow the format of the array of test-objects below

            export type GetEncodedTokenJwtCaseType = {
              index?: number
              description: string
              params: GetEncodedTokenJwtParamsType
              options?: GetEncodedTokenJwtOptionsType
              paramsWithAssignedDate?: { timestamp: number }
              expected: GetEncodedTokenJwtResType
              expectedError?: string // Only if is absolutely needed
            }

            export const getEncodedTokenJwtCases: GetEncodedTokenJwtCaseType[] = [
              {
                index: 0,
                description: '<brief test description>',
                params: {},
                options: {},
                expected: '',
              },
            ]
 */

type GetEncodedTokenJwtParamsType = {
  payload: JwtPayload
  secretPrivateKey?: string
  algorithm?: Algorithm
  expiresIn?: number
}

type GetEncodedTokenJwtOptionsType = { funcParent?: string }

type GetEncodedTokenJwtResType = string

type GetEncodedTokenJwtType = (
  params: GetEncodedTokenJwtParamsType,
  options?: GetEncodedTokenJwtOptionsType,
) => GetEncodedTokenJwtResType

const optionsDefault = {
  funcParent: 'getEncodedTokenJwt',
} satisfies Required<GetEncodedTokenJwtOptionsType>

const resDefault: GetEncodedTokenJwtResType = ''

const THIRTY_DAYS_IN_SECONDS = 2592000 // 30 * 24 * 60 * 60

/**
 * @description Function to getEncodedTokenJwt
 * @usage
   import { getEncodedTokenJwt, GetEncodedTokenJwtParamsType, GetEncodedTokenJwtOptionsType, GetEncodedTokenJwtResType } from '../getEncodedTokenJwt/getEncodedTokenJwt'
   const getEncodedTokenJwtParams: GetEncodedTokenJwtParamsType = {}
   const getEncodedTokenJwtOptions: GetEncodedTokenJwtOptionsType = {}
   getEncodedTokenJwt(getEncodedTokenJwtParams, getEncodedTokenJwtOptions)
*/

const getEncodedTokenJwtUnsafe: GetEncodedTokenJwtType = (
  {
    payload,
    secretPrivateKey = 'SECRET_WEB_TOKEN',
    algorithm = 'HS256',
    expiresIn = THIRTY_DAYS_IN_SECONDS,
  }: GetEncodedTokenJwtParamsType,
  options?: GetEncodedTokenJwtOptionsType,
) => {
  let secretPrivateToken = secretPrivateKey
  if (process.env?.NODE_ENV) {
    const envConfig = dotenv.parse(fs.readFileSync(`.env.${process.env?.NODE_ENV}`))
    secretPrivateToken = envConfig[secretPrivateKey]
  }

  consoler('getEncodedTokenJwt [82]', { 'process.env?.NODE_ENV': process.env?.NODE_ENV })

  const token = jwt.sign(payload, secretPrivateToken, {
    algorithm,
    expiresIn,
  })

  return token
}

const getEncodedTokenJwt = withTryCatchFinallyWrapper<
  GetEncodedTokenJwtParamsType,
  GetEncodedTokenJwtOptionsType,
  GetEncodedTokenJwtResType
>(getEncodedTokenJwtUnsafe, {
  optionsDefault,
  resDefault,
  funcMode: FuncModeEnumType.common,
  isFinally: false,
})

export type {
  GetEncodedTokenJwtOptionsType,
  GetEncodedTokenJwtParamsType,
  GetEncodedTokenJwtResType,
  GetEncodedTokenJwtType,
}
export { getEncodedTokenJwt }
