import request from "@/utils/request.js";

/**
 * 根据课程ID获取成绩
 */
export const getGradeByCourseAndStudentService = (courseId) => {
    return request.get(`/student/score/getGrade/${courseId}`);
}


