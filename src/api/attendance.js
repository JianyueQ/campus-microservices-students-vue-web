import request from "@/utils/request";

/**
 * 分页查询考勤发起列表
 */
export const getAttendanceInitiateListService = (params) => {
    return request.get('/student/attendance/initiate/list', {params});
}

/**
 * 查询课程列表（用于左侧树形结构）
 */
export const getCourseListService = (params) => {
    return request.get('/student/course/courseList', {params});
}

/**
 * 获取进行中的考勤的剩余时间
 */
export const getAttendanceRemainingTimeService = (id) => {
    return request.get(`/student/attendance/remainingTime/${id}`);
}

/**
 * 签到接口
 */
export const signInService = (data) => {
    return request.post('/student/attendance/signIn', data);
}

