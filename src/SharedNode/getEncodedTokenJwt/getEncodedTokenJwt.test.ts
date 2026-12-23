import { describe, expect, it } from '@jest/globals'
// import { withAssignedDate } from '../withAssignedDate'
import { withAssignedDate } from 'yourails_common'
import { consoler } from '../consoler'
// import { consoler } from '../../sharedNode/consoler'
import { getEncodedTokenJwt } from './getEncodedTokenJwt'
import {
  type GetEncodedTokenJwtCaseType,
  getEncodedTokenJwtCases,
} from './getEncodedTokenJwt.cases'

/**
 * @description Test to challenge function getEncodedTokenJwt
 * @test pnpm jest getEncodedTokenJwt.test.ts --coverage --collectCoverageFrom="src/**\/getEncodedTokenJwt.ts"
 */
describe('getEncodedTokenJwt', () => {
  const pad = (n: number | undefined) => String(n ?? '').padStart(2, '0')
  const allCasesLabeled = getEncodedTokenJwtCases.map((c) => ({ ...c, label: pad(c.index) }))

  it.each(allCasesLabeled)(
    '$label $description',
    async ({
      description,
      params,
      options,
      paramsWithAssignedDate,
      expected,
      expectedError,
    }: GetEncodedTokenJwtCaseType) => {
      let getWithDate = getEncodedTokenJwt
      if (paramsWithAssignedDate?.timestamp)
        getWithDate = withAssignedDate(paramsWithAssignedDate)(getWithDate)

      if (expectedError) {
        expect(() => getEncodedTokenJwt(params, options)).toThrow(expectedError)
      } else {
        const output: ReturnType<typeof getEncodedTokenJwt> = await (
          getWithDate as typeof getEncodedTokenJwt
        )(params, options)
        consoler('getEncodedTokenJwt.test', { description, params, output })

        expect(output).toEqual(expected)
      }
    },
  )
})
