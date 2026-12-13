import { consoler } from './consoler'
import { consolerError } from './consolerError'

interface GetServerGitDataResType {
  commitHash: string
  commitMsg: string
  commitDate: string
}

const resultDefault: GetServerGitDataResType = { commitHash: '', commitMsg: '', commitDate: '' }

/**
 * @description Function to return Git server last commit data
 * @returns IGetServerGitData
 */
export const getServerGitData = (repoPath: string = process.cwd()): GetServerGitDataResType => {
  if (typeof window !== 'undefined') return { commitHash: '', commitMsg: '', commitDate: '' }
  // if (process.env.NODE_ENV !== 'development') return resultDefault

  const { execSync } = require('node:child_process')
  try {
    const commitHash = execSync('git rev-parse HEAD', { cwd: repoPath }).toString().trim()
    const commitMsg = execSync('git log --format=%B -n 1', { cwd: repoPath }).toString().trim()
    const commitDate = execSync('git --no-pager log -1 --format="%ai"', { cwd: repoPath })
      .toString()
      .trim()
    return { commitHash, commitMsg, commitDate }
  } catch (error) {
    consolerError('getServerGitData [30]', error)
    return resultDefault
  }
}

/**
 * @run npx tsx src/sharedNode/getServerGitData.ts
 */
// void (async () => {
//   const output = await getServerGitData('/Users/admin/Dev/yourails_nestjs_server')

//   consoler(`getTemplateFunc.run [40]`, {
//     output,
//   })
// })()
