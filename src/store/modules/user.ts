import { defineStore } from 'pinia'
import { login as loginApi, logout as logoutApi, getUserInfo } from '@/api/auth'
import type { LoginData, UserInfoVO } from '@/api/types'
import { getToken, setToken, removeToken } from '@/utils/auth'

interface UserState {
  token: string
  userInfo: UserInfoVO | null
  /** 按钮级权限标识集合 */
  perms: string[]
}

export const useUserStore = defineStore('user', {
  state: (): UserState => ({
    token: getToken() || '',
    userInfo: null,
    perms: [],
  }),
  actions: {
    async loginAction(data: LoginData) {
      const { token } = await loginApi(data)
      this.token = token
      setToken(token)
    },
    setUserInfo(userInfo: UserInfoVO, perms: string[]) {
      this.userInfo = userInfo
      this.perms = perms
    },
    resetToken() {
      this.token = ''
      this.userInfo = null
      this.perms = []
      removeToken()
    },
    async logoutAction() {
      // 后端登出失败不阻塞本地清理
      await logoutApi().catch(() => {})
      this.resetToken()
    },
    async fetchUserInfoAction() {
      const info = await getUserInfo()
      this.userInfo = info
      return info
    },
  },
  // 仅持久化 token；userInfo/perms 刷新后由守卫重新拉取，保证权限变更即时生效
  persist: { pick: ['token'] },
})
