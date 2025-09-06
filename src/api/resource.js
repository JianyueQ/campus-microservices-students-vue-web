import request from "@/utils/request";

/**
 * 分页查询资源列表
 */
export const getResourceListService = (params) => {
    return request.get('/student/resource/list', { params });
}


/**
 * 查询课程列表
 */
export const getCourseListService = (params) => {
    return request.get('/student/course/courseList', {params});
}
