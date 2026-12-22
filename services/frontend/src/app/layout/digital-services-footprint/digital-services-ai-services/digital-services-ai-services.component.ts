/*
 * G4IT
 * Copyright 2023 Sopra Steria
 *
 * This product includes software developed by
 * French Ecological Ministery (https://gitlab-forge.din.developpement-durable.gouv.fr/pub/numeco/m4g/numecoeval)
 */
import { Component, computed, inject, input, OnInit } from "@angular/core";
import { Router } from "@angular/router";
import { TranslateModule } from "@ngx-translate/core";
import { MessageService } from "primeng/api";
import { DrawerModule } from "primeng/drawer";
import { firstValueFrom } from "rxjs";
import { DigitalServiceAIServiceConfig } from "src/app/core/interfaces/digital-service.interfaces";
import { MapString } from "src/app/core/interfaces/generic.interfaces";
import { InAiServiceRest } from "src/app/core/interfaces/input.interface";
import { UserService } from "src/app/core/service/business/user.service";
import { InAiServicesService } from "src/app/core/service/data/in-out/in-ai-services.service";
import { DigitalServiceStoreService } from "src/app/core/store/digital-service.store";
import { DigitalServiceTableComponent } from "../../common/digital-service-table/digital-service-table.component";
import { DigitalServicesAIServicesSidePanelComponent } from "./digital-services-ai-services-side-panel/digital-services-ai-services-side-panel.component";

@Component({
    selector: "app-digital-services-ai-services",
    templateUrl: "./digital-services-ai-services.component.html",
    providers: [MessageService],
    standalone: true,
    imports: [
        DigitalServiceTableComponent,
        DrawerModule,
        DigitalServicesAIServicesSidePanelComponent,
        TranslateModule,
    ],
})
export class DigitalServicesAIServicesComponent implements OnInit {
    private readonly inAiServicesService = inject(InAiServicesService);
    protected digitalServiceStore = inject(DigitalServiceStoreService);

    dsVersionUid = input("");

    sidebarVisible: boolean = false;
    sidebarPurpose: string = "";
    ai: DigitalServiceAIServiceConfig = {} as DigitalServiceAIServiceConfig;
    digitalServiceUid = "";

    aiServices = computed(() => {
        return this.digitalServiceStore
            .inAiServices()
            .map((aiService: InAiServiceRest) =>
                this.toDigitalServiceAIServiceConfig(
                    aiService,
                    this.digitalServiceStore.countryMap(),
                ),
            );
    });

    headerFields = ["name", "aiProvider", "aiModel", "tokenQuantity", "locationValue"];

    constructor(
        public userService: UserService,
        private readonly router: Router,
    ) {}

    ngOnInit(): void {
        this.digitalServiceUid = this.router.url.split("/")[6];
        void this.getAIServices();
    }

    async getAIServices() {
        await this.digitalServiceStore.initInAiServices(this.dsVersionUid());
    }

    changeSidebar(event: boolean) {
        this.sidebarVisible = event;
    }

    setItem(event: any) {
        const index = event.index;
        delete event.index;

        this.ai = { ...event };
        this.ai.idFront = index;
    }

    async deleteItem(event: DigitalServiceAIServiceConfig) {
        await firstValueFrom(this.inAiServicesService.delete(event.id, this.dsVersionUid()));
        await this.getAIServices();
        this.digitalServiceStore.setEnableCalcul(true);
    }

    setAIservices(ai: DigitalServiceAIServiceConfig, index: number) {
        this.ai = { ...ai };
        this.ai.idFront = index;
    }

    resetAIServices() {
        this.ai = {} as DigitalServiceAIServiceConfig;
    }

    async updateAIServices(ai: DigitalServiceAIServiceConfig) {
        if (ai.id) {
            await firstValueFrom(this.inAiServicesService.update(this.toInAiServiceRest(ai)));
        } else {
            await firstValueFrom(this.inAiServicesService.create(this.toInAiServiceRest(ai)));
        }
        await this.getAIServices();
        this.digitalServiceStore.setEnableCalcul(true);
    }

    async deleteAIServices(ai: DigitalServiceAIServiceConfig) {
        this.ai.digitalServiceUid = this.digitalServiceUid;
        await firstValueFrom(
            this.inAiServicesService.delete(ai.id, this.dsVersionUid()),
        );
        await this.getAIServices();
        this.digitalServiceStore.setEnableCalcul(true);
    }

    //mapper
    toInAiServiceRest(ai: DigitalServiceAIServiceConfig): InAiServiceRest {
        return {
            id: ai.id,
            digitalServiceUid: ai.digitalServiceUid,
            digitalServiceVersionUid: this.dsVersionUid(),
            serviceName: ai.name,
            outputTokens: ai.tokenQuantity,
            provider: ai.aiProvider,
            model: ai.aiModel,
            location: ai.location.code,
        };
    }

    toDigitalServiceAIServiceConfig(
        aiService: InAiServiceRest,
        countryMap: MapString,
    ): DigitalServiceAIServiceConfig {
        return {
            id: aiService.id!,
            digitalServiceUid: aiService.digitalServiceUid!,
            name: aiService.serviceName,
            tokenQuantity: aiService.outputTokens!,
            aiProvider: aiService.provider!,
            aiModel: aiService.model!,
            location: {
                code: aiService.location,
                name: countryMap[aiService.location] || aiService.location,
            },
            locationValue: countryMap[aiService.location] || aiService.location,
        };
    }

    focusAIButton() {
        setTimeout(() => {
            const id =
                this.ai.idFront !== undefined ? `add-ai${this.ai.idFront}` : "add-ai";

            document.getElementById(id)?.querySelector("button")?.focus();
        }, 400);
    }
}

