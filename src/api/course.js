import request from '@/utils/request'

// 获取可选课程列表
export const getAvailableCoursesService = (params) => {
    return request.get('/student/course/page', { params })
}

// 获取已选课程列表
export const getSelectedCoursesService = (params) => {
    return request.get('/student/course/listSelectedCourse', { params })
}

// 选课
export const selectCourseService = (data) => {
    return request.post('/student/course/select', data)
}

// // 删除选课（整合取消选课和批量取消选课）
// export const deselectCoursesService = (data,) => {
//     return request.delete('/student/course/deselect', { data })
// }
// 删除选课（整合取消选课和批量取消选课）
export const deselectCoursesService = (data, skipGlobalError = false) => {
    return request.delete('/student/course/deselect', {
        data,
        skipGlobalError
    })
}

// 获取课程人数信息的API
export const getCourseStudentCountService = (courseIds) => {
    return request.get('/student/course/getCurrentAndMaxStudentCount', {
        params: { courseIds },
        paramsSerializer: {
            indexes: null // 避免数组参数添加索引
        }
    })
}
