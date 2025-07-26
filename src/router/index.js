import {createRouter, createWebHistory} from 'vue-router'

//导入组件
import Notice from "@/views/notice/Notice.vue";
import index from "@/views/layout/index.vue";
import Login from "@/views/Login.vue";
import NotFound from "@/views/error/404.vue"
import ResourceManagement from "@/views/resource/ResourceManagement.vue";
import UserIndex from "@/views/userIndex/UserIndex.vue";
import ScoreQuery from "@/views/score/ScoreQuery.vue";
import CourseSelection from "@/views/course/CourseSelection.vue";
import ScheduleQuery from "@/views/schedule/ScheduleQuery.vue";
import AttendanceCheck from "@/views/attendance/AttendanceCheck.vue";


//定义路由关系
const routes = [
    {path: '/login', component: Login, meta: {title: '登录页'}},
    {
        //重定向路由redirect
        path: '/', component: index, redirect: '/notice', meta: {title: '首页', requiresAuth: true}, children: [
            {
                path: '/notice',
                component: Notice,
                meta: {title: '公告通知查看', requiresAuth: true}
            },
            {
                path: '/schedule',
                component: ScheduleQuery,
                meta: {title: '课表查询', requiresAuth: true}
            },
            {
                path: '/course',
                component: CourseSelection,
                meta: {title: '选课管理', requiresAuth: true}
            },
            {   path: '/score',
                component: ScoreQuery,
                meta: {title: '成绩查询', requiresAuth: true}
            },
            {   path: '/resource',
                component: ResourceManagement,
                meta: {title: '资源下载', requiresAuth: true}
            },
            {   path: '/attendance',
                component: AttendanceCheck,
                meta: {title: '考勤签到', requiresAuth: true}
            },
            {
                path: '/user/index',
                component: UserIndex,
                meta: {title: '个人中心', requiresAuth: true}
            },
        ]
    },
    // 最后添加 404 页面路由
    {
        path: '/:pathMatch(.*)*',
        component: NotFound,
        meta: {title: '404'}
    }
];

//创建路由器
const router = createRouter({
    history: createWebHistory(),
    routes: routes,
})

//导出路由器
export default router
