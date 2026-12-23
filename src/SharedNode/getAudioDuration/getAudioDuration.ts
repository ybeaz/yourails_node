import { spawn } from 'node:child_process'
import { stat } from 'node:fs/promises'
import { basename } from 'node:path'
import {
  FuncModeEnumType,
  WithTryCatchFinallyWrapperOptionsType,
  withTryCatchFinallyWrapper,
} from 'yourails_common'
import { consoler } from '../consoler'
import { consolerError } from '../consolerError'

type GetAudioDurationParamsType = { pathFileAbs: string }

type GetAudioDurationOptionsType = { funcParent?: string }

type GetAudioDurationResType = number

type GetAudioDurationType = (
  params: GetAudioDurationParamsType,
  options?: GetAudioDurationOptionsType,
) => Promise<GetAudioDurationResType>

const optionsDefault = {
  funcParent: 'getAudioDuration',
} satisfies Required<GetAudioDurationOptionsType>

const firstLine = (s: string) => s.trim().split('\n')[0]

/**
 * @description Function to run ffprobe and get audio duration
 * @import import { getAudioDuration } from './getAudioDuration'
 */
const getAudioDurationUnsafe: GetAudioDurationType = (
  { pathFileAbs }: GetAudioDurationParamsType,
  options: GetAudioDurationOptionsType = optionsDefault,
) => {
  return new Promise((resolve, reject) => {
    const fail = (message: string) => {
      consolerError('getAudioDuration [40]', message) // always visible, even if a caller swallows the rejection
      reject(new Error(message))
    }

    const probe = spawn('ffprobe', [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'default=noprint_wrappers=1:nokey=1',
      pathFileAbs,
    ])

    let output = ''
    let errorOutput = ''

    probe.stdout.on('data', (d) => (output += d.toString()))
    probe.stderr.on('data', (d) => (errorOutput += d.toString()))

    // ENOENT here means the ffprobe binary itself is missing
    probe.on('error', (e: NodeJS.ErrnoException) =>
      fail(`ffprobe spawn failed (${e.code ?? e.message}): ${basename(pathFileAbs)}`),
    )

    probe.on('close', async (code, signal) => {
      const duration = parseFloat(output.trim())

      if (Number.isFinite(duration) && duration > 0) {
        return resolve(duration)
      }

      const size = await stat(pathFileAbs)
        .then((s) => `${s.size}B`)
        .catch(() => 'missing')

      const reason =
        firstLine(errorOutput) ||
        (signal ? `killed by ${signal}` : '') ||
        (output.trim() ? `unparsable output "${firstLine(output).slice(0, 40)}"` : 'empty output')

      fail(`ffprobe failed: ${basename(pathFileAbs)} (${size}, exit=${code ?? signal}): ${reason}`)
    })
  })
}

const resDefault: GetAudioDurationResType = 0

const getAudioDuration = withTryCatchFinallyWrapper<
  GetAudioDurationParamsType,
  GetAudioDurationOptionsType,
  GetAudioDurationResType
>(getAudioDurationUnsafe, {
  optionsDefault,
  resDefault,
  funcMode: FuncModeEnumType.common,
  isFinally: false,
})

type GetAudioDurationTestType = {
  description?: string
  params: Parameters<typeof getAudioDuration>[0]
  paramsWithAssignedDate?: { timestamp: number }
  options: Parameters<typeof getAudioDuration>[1]
  expected: ReturnType<typeof getAudioDuration>
}

const getAudioDurationTests: GetAudioDurationTestType[] = [
  {
    description: 'basic test getAudioDuration',
    params: {
      pathFileAbs:
        '/Users/admin/Dev/yourails_media_crud/src/getAudioDuration/__mocks__/kokoro-af_bella-0.9.wav',
    },
    options: {},
    expected: 26.65,
  },
]

export type {
  GetAudioDurationOptionsType,
  GetAudioDurationParamsType,
  GetAudioDurationResType,
  GetAudioDurationTestType,
  GetAudioDurationType,
}
export { getAudioDuration, getAudioDurationTests }

/**
 * @description Here the file is being run directly
 * @run npx tsx src/getAudioDuration/getAudioDuration.ts
 * @test pnpm jest getAudioDuration.test.ts --coverage --collectCoverageFrom="src/getAudioDuration/getAudioDuration.ts"
 */
if (require.main === module) {
  ;(async () => {
    const promises = getAudioDurationTests.map(
      async (test: GetAudioDurationTestType, index: number) => {
        const { description, params, options, expected } = test

        const output = await getAudioDuration(params, options)
        consoler(`getAudioDuration [90-${index}]`, {
          description,
          params,
          expected,
          output,
          tested: JSON.stringify(output) === JSON.stringify(expected),
        })
      },
    )
    await Promise.all(promises)
  })()
}
