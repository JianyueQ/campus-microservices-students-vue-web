import request from "@/utils/request";

/**
 * 获取公告列表
 */
export const getAnnouncementListService = (params) => {
    return request.get('/student/announcement/list', { params });
}

/**
 * 获取公告详情
 */
export const getAnnouncementByIdService = (id) => {
    return request.get(`/student/announcement/${id}`);
}

/**
 * 获取公告的浏览数量
 */
export const getAnnouncementViewCountService = (id) => {
    return request.get(`/student/announcement/browseCount/${id}`);
}
