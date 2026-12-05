import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { SMS_QUOTE_ACTIVATE_TASK_HANDLER } from '@/modules/cron/cron.constants'
import { TaskHandler, TaskHandlerResult } from '@/modules/cron/handlers/task-handler.interface'
import * as feign from '@wlisfes/chat-web-base-schema/feign'

/** 每分钟触发短信服务，把到点的报价状态落库并刷新发送侧报价缓存。 */
@Injectable()
export class SmsQuoteActivateTaskHandler implements TaskHandler {
    public readonly handler = SMS_QUOTE_ACTIVATE_TASK_HANDLER

    constructor(
        private readonly configService: ConfigService,
        private readonly smsFeignClient: feign.FeignClientSmsManager,
        private readonly logger: Logger
    ) {}

    /** 使用服务间凭据调用短信服务。接口失败交给任务重试，下一分钟也会再次刷新。 */
    public async execute(): Promise<TaskHandlerResult> {
        const authorization = feign.resolveFeignServiceAuthorization(this.configService)
        this.logger.log('调用 SMS 刷新报价状态：POST /feign/sms/quote/activate', SmsQuoteActivateTaskHandler.name)
        const startedAt = Date.now()
        const response = await this.smsFeignClient.httpBaseSmsQuoteActivate(authorization, {})
        const summary = `生效 ${response.activated} 条，失效 ${response.expired} 条，缓存变更 ${response.cached} 条`
        this.logger.log(`SMS 报价状态刷新返回（耗时 ${Date.now() - startedAt}ms）：${summary}`, SmsQuoteActivateTaskHandler.name)
        return { summary, activated: response.activated, expired: response.expired, cached: response.cached }
    }
}
