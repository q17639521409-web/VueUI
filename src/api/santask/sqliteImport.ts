import { request } from './http'
import type { SqliteAffected, SqliteInsertRequest, SqliteScalarResult } from './types'

/** 执行多条 SQL（分号分隔，单事务） */
export function executeSql(data: { dbFile: string; sql: string }) {
  return request<SqliteAffected>({ url: '/api/SqliteImport/ExecuteSql', method: 'post', data })
}

/** 上传 .sql 文件执行（multipart：file + dbFile） */
export function executeSqlFile(form: FormData) {
  return request<SqliteAffected>({ url: '/api/SqliteImport/ExecuteSqlFile', method: 'post', data: form })
}

/** 批量插入（每 rowsPerStatement 行分块） */
export function insert(data: SqliteInsertRequest) {
  return request<SqliteAffected>({ url: '/api/SqliteImport/Insert', method: 'post', data })
}

/** 标量查询（如 SELECT COUNT(*)） */
export function scalar(data: { dbFile: string; sql: string }) {
  return request<SqliteScalarResult>({ url: '/api/SqliteImport/Scalar', method: 'post', data })
}