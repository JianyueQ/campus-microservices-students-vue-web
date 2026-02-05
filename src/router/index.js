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
// 导入token和用户信息store
import { useTokenStore } from '@/stores/token';
import { useUserInfoStore } from '@/stores/user';
import Qa from "@/views/qa/Qa.vue";
import Chat from "@/views/message/chat.vue";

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
                path: '/chat',
                component: Chat,
                meta: {title: '聊天', requiresAuth: true}
            },
            {
                path: '/Qa',
                component: Qa,
                meta: {title: 'AI助手', requiresAuth: true}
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

// 添加导航守卫
router.beforeEach((to, from, next) => {
    // 如果访问的是登录页面，直接放行
    if (to.path === '/login') {
        next();
        return;
    }

    // 检查是否需要认证
    if (to.meta.requiresAuth) {
        const tokenStore = useTokenStore();
        const userInfoStore = useUserInfoStore();

        // 如果没有token或用户信息，跳转到登录页
        if (!tokenStore.token || !userInfoStore.info || Object.keys(userInfoStore.info).length === 0) {
            next('/login');
            return;
        }
    }

    // 其他情况正常放行
    next();
});

//导出路由器
export default router
