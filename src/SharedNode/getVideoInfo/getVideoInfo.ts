import { execFile } from 'node:child_process'
import { stat } from 'node:fs/promises'
import { basename } from 'node:path'
import { promisify } from 'node:util'

import { FuncModeEnumType, VideoInfoSchemaType, withTryCatchFinallyWrapper } from 'yourails_common'
import { consoler } from 'yourails_node'

const execFileAsync = promisify(execFile)

type FfprobeResultType = {
  format: Record<string, any>
  streams: Array<Record<string, any>>
  chapters?: Array<Record<string, any>>
}

const getVideoInfoFfprobe = async (
  { pathFileAbs }: { pathFileAbs: string },
  { countFrames = false }: { countFrames?: boolean } = {},
): Promise<FfprobeResultType> => {
  const args = [
    '-v',
    'error', // was "quiet"; keeps stderr for real problems only
    '-print_format',
    'json',
    '-show_format',
    '-show_streams',
    '-show_chapters',
    '-show_error',
    ...(countFrames ? ['-count_frames', '-count_packets'] : []),
    pathFileAbs, // no shell, so no quoting issues
  ]

  let stdout = ''
  let stderr = ''
  let exitCode: number | string | undefined

  try {
    ;({ stdout, stderr } = await execFileAsync('ffprobe', args, {
      maxBuffer: 1024 * 1024 * 10,
    }))
  } catch (e: any) {
    // Non-zero exit: ffprobe's JSON error is in e.stdout, text in e.stderr
    stdout = e.stdout ?? ''
    stderr = e.stderr ?? ''
    exitCode = e.code // number = exit code, 'ENOENT' = binary missing
  }

  let parsed: (FfprobeResultType & { error?: { code: number; string: string } }) | undefined
  try {
    parsed = stdout.trim() ? JSON.parse(stdout) : undefined
  } catch {
    /* handled below */
  }

  if (exitCode !== undefined || parsed?.error || !parsed) {
    const size = await stat(pathFileAbs)
      .then((s) => `${s.size}B`)
      .catch(() => 'missing')
    const reason =
      parsed?.error?.string ??
      stderr.trim().split('\n')[0] ??
      (exitCode === 'ENOENT' ? 'ffprobe binary not found' : 'empty output')
    throw new Error(
      `getVideoInfo [65] ffprobe failed: ${basename(pathFileAbs)} (${size}, exit=${exitCode ?? 0}): ${reason || 'empty output'}`,
    )
  }

  if (stderr.trim()) {
    console.error(
      `getVideoInfo [70] ffprobe warning ${basename(pathFileAbs)}: ${stderr.trim().split('\n')[0]}`,
    )
  }

  return parsed
}

/**
 * @prompt Context: Unit tests typescript challenge
           Question: Suggest unit test data to test the function with the description below
           Format: Follow the format of the array of test-objects below
           [
             {
               description: 'basic test getValidatedEntityLinksFilesReadable',
              params: {},
               options: {},
               expected: '',
             },
           ]
 */

type GetVideoInfoParamsType = { pathFileAbs: string }

type GetVideoInfoOptionsType = { funcParent?: string }

type GetVideoInfoResType = VideoInfoSchemaType

type GetVideoInfoType = (
  params: GetVideoInfoParamsType,
  options?: GetVideoInfoOptionsType,
) => Promise<GetVideoInfoResType>

const optionsDefault = {
  funcParent: 'getVideoInfo',
} satisfies Required<GetVideoInfoOptionsType>

const resDefault: GetVideoInfoResType = {
  width: 0,
  height: 0,
  rotation: 0,
  displayAspectRatio: '',
  sampleAspectRatio: '',
  isPortrait: true,
  durationSec: 0,
  codecName: '',
  fps: 0,
  bitrate: 0,
  sizeBytes: 0,
  sizeKb: 0,
  sizeMb: 0,
}

/**
 * @description Function to getVideoInfo
 * @usage
   import { getVideoInfo, GetVideoInfoParamsType, GetVideoInfoOptionsType } from './getVideoInfo/getVideoInfo'
   const getVideoInfoParams: GetVideoInfoParamsType = {}
   const getVideoInfoOptions: GetVideoInfoOptionsType = {}
   getVideoInfo(getVideoInfoParams, getVideoInfoOptions)
*/
const getVideoInfoUnsafe: GetVideoInfoType = async (
  { pathFileAbs }: GetVideoInfoParamsType,
  options: GetVideoInfoOptionsType = optionsDefault,
) => {
  const info = await getVideoInfoFfprobe({ pathFileAbs })
  const videoStream = info.streams.find((s: any) => s.codec_type === 'video')

  if (!videoStream) throw new Error(`No video stream found in ${pathFileAbs}`)

  const width = videoStream.width
  const height = videoStream.height
  const rotation = videoStream.side_data_list?.find((sd: any) => 'rotation' in sd)?.rotation ?? 0

  const parseFrameRate = (rateStr: string): number => {
    const [num, den] = rateStr.split('/').map(Number)
    return den ? num / den : num
  }

  const fps = parseFrameRate(videoStream.avg_frame_rate)

  const sizeBytes = parseInt(info.format.size, 10) // 👈 ffprobe returns this as a string
  const sizeKb = sizeBytes / 1024
  const sizeMb = sizeKb / 1024

  return {
    width,
    height,
    rotation,
    displayAspectRatio: videoStream.display_aspect_ratio,
    sampleAspectRatio: videoStream.sample_aspect_ratio,
    isPortrait: rotation % 180 !== 0 ? width > height : height > width,
    durationSec: parseFloat(info.format.duration),
    codecName: videoStream.codec_name,
    fps, // e.g. "30/1" -> 30
    bitrate: info.format.bit_rate ? parseInt(info.format.bit_rate, 10) : 0,
    sizeBytes,
    sizeKb: parseFloat(sizeKb.toFixed(2)),
    sizeMb: parseFloat(sizeMb.toFixed(2)),
  }
}

const getVideoInfo = withTryCatchFinallyWrapper<
  GetVideoInfoParamsType,
  GetVideoInfoOptionsType,
  GetVideoInfoResType
>(getVideoInfoUnsafe, {
  optionsDefault,
  resDefault,
  funcMode: FuncModeEnumType.common,
  isFinally: false,
})

type GetVideoInfoCaseType = {
  index?: number
  description?: string
  params: Parameters<typeof getVideoInfo>[0]
  paramsWithAssignedDate?: { timestamp: number }
  options?: Parameters<typeof getVideoInfo>[1]
  expected: ReturnType<typeof getVideoInfo>
}

export type {
  GetVideoInfoCaseType,
  GetVideoInfoOptionsType,
  GetVideoInfoParamsType,
  GetVideoInfoResType,
  GetVideoInfoType,
}
export { getVideoInfo }
