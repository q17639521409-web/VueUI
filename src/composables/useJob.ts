import { onBeforeUnmount, ref } from 'vue'
import { request } from '@/api/santask/http'
import { buildDownloadUrl } from '@/api/santask/jobs'
import type { JobAccepted, JobSnapshot, JobStatus } from '@/api/santask/types'

/**
 * SanTask 异步任务轮询 composable（5 个异步模块共用）：
 * submit(url, body) → 拿到 jobId → 每 1s 轮询 /api/Jobs/Status，直到 Succeeded / Failed。
 * 组件卸载与重复提交时会自动清理定时器。
 */
export function useJob<R = unknown>() {
  const jobId = ref('')
  const status = ref<JobStatus | ''>('')
  const progress = ref<string[]>([])
  const result = ref<R | null>(null)
  const files = ref<string[]>([])
  const error = ref('')
  const submitting = ref(false)

  let timer: number | undefined

  function stop() {
    if (timer !== undefined) {
      clearTimeout(timer)
      timer = undefined
    }
  }

  function reset() {
    stop()
    jobId.value = ''
    status.value = ''
    progress.value = []
    result.value = null
    files.value = []
    error.value = ''
  }

  async function poll() {
    stop()
    try {
      const snap = await request<JobSnapshot<R>>({
        url: '/api/Jobs/Status',
        method: 'get',
        params: { id: jobId.value },
      })
      status.value = snap.status
      progress.value = snap.progress || []
      if (snap.status === 'Running') {
        timer = window.setTimeout(poll, 1000)
      } else {
        result.value = snap.result
        files.value = snap.files || []
        error.value = snap.error || ''
      }
    } catch {
      // 错误提示已由 http 拦截器处理；这里兜底标记状态，避免界面停在"运行中"
      status.value = ''
      error.value = '查询任务状态失败，服务可能已重启，请到任务中心确认'
    }
  }

  async function submit(url: string, body: unknown) {
    stop()
    submitting.value = true
    try {
      const res = await request<JobAccepted>({ url, method: 'post', data: body })
      reset()
      jobId.value = res.jobId
      status.value = 'Running'
      await poll()
    } finally {
      submitting.value = false
    }
  }

  /** 下载当前任务的产物（name 必须来自 files） */
  function download(name: string) {
    window.open(buildDownloadUrl(jobId.value, name), '_blank')
  }

  onBeforeUnmount(stop)

  return {
    jobId,
    status,
    progress,
    result,
    files,
    error,
    submitting,
    submit,
    stop,
    reset,
    download,
    downloadUrl: (name: string) => buildDownloadUrl(jobId.value, name),
  }
}