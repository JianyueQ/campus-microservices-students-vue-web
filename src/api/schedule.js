import request from '@/utils/request'

// 获取学生课表
export const getStudentScheduleService = (params) => {
    return request.get('/student/schedule/list', { params })
}

// 获取课程详细信息
export const getCourseDetailService = (id) => {
    return request.get(`/student/schedule/detail/${id}`)
}
