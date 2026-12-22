import { TestBed } from "@angular/core/testing";
import { of } from "rxjs";
import {
    DigitalService,
    Host,
    NetworkType,
    TerminalsType,
} from "../interfaces/digital-service.interfaces";
import {
    InAiServiceRest,
    InDatacenterRest,
    InPhysicalEquipmentRest,
    InVirtualEquipmentRest,
} from "../interfaces/input.interface";
import { InAiServicesService } from "../service/data/in-out/in-ai-services.service";
import { InPhysicalEquipmentsService } from "../service/data/in-out/in-physical-equipments.service";
import { InVirtualEquipmentsService } from "../service/data/in-out/in-virtual-equipments.service";
import { DigitalServiceStoreService } from "./digital-service.store";

describe("DigitalServiceStoreService", () => {
    let service: DigitalServiceStoreService;

    const mockInPhysicalEquipmentsService = {
        get: jasmine
            .createSpy("get")
            .and.returnValue(
                of([{ id: 1, label: "PE1" }] as unknown as InPhysicalEquipmentRest[]),
            ),
    };

    const mockInVirtualEquipmentsService = {
        getByDigitalService: jasmine
            .createSpy("getByDigitalService")
            .and.returnValue(
                of([{ id: 10, label: "VE1" }] as unknown as InVirtualEquipmentRest[]),
            ),
    };

    const mockInAiServicesService = {
        getByDigitalServiceVersion: jasmine
            .createSpy("getByDigitalServiceVersion")
            .and.returnValue(
                of([{ id: 20, serviceName: "AI1" }] as unknown as InAiServiceRest[]),
            ),
    };

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            providers: [
                DigitalServiceStoreService,
                {
                    provide: InPhysicalEquipmentsService,
                    useValue: mockInPhysicalEquipmentsService,
                },
                {
                    provide: InVirtualEquipmentsService,
                    useValue: mockInVirtualEquipmentsService,
                },
                {
                    provide: InAiServicesService,
                    useValue: mockInAiServicesService,
                },
            ],
        }).compileComponents();
        service = TestBed.inject(DigitalServiceStoreService);
    });

    it("should create", () => {
        expect(service).toBeTruthy();
    });

    it("should have initial default values", () => {
        expect(service.enableCalcul()).toBeFalse();
        expect(service.ecomindEnableCalcul()).toBeFalse();
        expect(service.inPhysicalEquipments()).toHaveSize(0);
        expect(service.inVirtualEquipments()).toHaveSize(0);
        expect(service.inAiServices()).toHaveSize(0);
        expect(service.isSharedDS()).toBeFalse();
    });

    it("setEnableCalcul & setEcoMindEnableCalcul should update signals", () => {
        service.setEnableCalcul(true);
        service.setEcoMindEnableCalcul(true);
        expect(service.enableCalcul()).toBeTrue();
        expect(service.ecomindEnableCalcul()).toBeTrue();
    });

    it("setDigitalService should update digitalService signal", () => {
        const ds = { uid: "ds-1" } as DigitalService;
        service.setDigitalService(ds);
        expect(service.digitalService().uid).toBe("ds-1");
    });

    it("setCountryMap should update countryMap signal", () => {
        service.setCountryMap({ FR: "France" });
        expect(service.countryMap()["FR"]).toBe("France");
    });

    it("setNetworkTypes / setTerminalDeviceTypes / setServerTypes should update lists", () => {
        service.setNetworkTypes([{ code: "NT1" } as NetworkType]);
        service.setTerminalDeviceTypes([{ code: "TT1" } as TerminalsType]);
        service.setServerTypes([{ value: "Server A" } as Host]);
        expect(service.networkTypes()[0].code).toBe("NT1");
        expect(service.terminalDeviceTypes()[0].code).toBe("TT1");
        expect(service.serverTypes()[0].value).toBe("Server A");
    });

    it("setInDatacenters should add displayLabel", () => {
        const dcs = [
            {
                name: "DC1|meta",
                location: "Paris",
                pue: 1.4,
            },
        ] as unknown as InDatacenterRest[];
        service.setInDatacenters(dcs);
        expect(service.inDatacenters()[0].displayLabel).toBe("DC1 (Paris - PUE = 1.4)");
    });

    it("setInPhysicalEquipments should update list", () => {
        const list = [{ id: 2 }] as unknown as InPhysicalEquipmentRest[];
        service.setInPhysicalEquipments(list);
        expect(service.inPhysicalEquipments()).toHaveSize(1);
        expect(service.inPhysicalEquipments()[0].id).toBe(2);
    });

    it("initInPhysicalEquipments should fetch and set data", async () => {
        await service.initInPhysicalEquipments("ds-1");
        expect(mockInPhysicalEquipmentsService.get).toHaveBeenCalledWith("ds-1");
        expect(service.inPhysicalEquipments()).toHaveSize(1);
    });

    it("setInVirtualEquipments should update list", () => {
        const list = [{ id: 9 }] as unknown as InVirtualEquipmentRest[];
        service.setInVirtualEquipments(list);
        expect(service.inVirtualEquipments()[0].id).toBe(9);
    });

    it("initInVirtualEquipments should fetch and set data", async () => {
        await service.initInVirtualEquipments("ds-2");
        expect(mockInVirtualEquipmentsService.getByDigitalService).toHaveBeenCalledWith(
            "ds-2",
        );
        expect(service.inVirtualEquipments()).toHaveSize(1);
    });

    it("setInAiServices should update list", () => {
        const list = [{ id: 21 }] as unknown as InAiServiceRest[];
        service.setInAiServices(list);
        expect(service.inAiServices()[0].id).toBe(21);
    });

    it("initInAiServices should fetch and set data", async () => {
        await service.initInAiServices("dsv-1");
        expect(
            mockInAiServicesService.getByDigitalServiceVersion,
        ).toHaveBeenCalledWith("dsv-1");
        expect(service.inAiServices()).toHaveSize(1);
        expect(service.inAiServices()[0].id).toBe(20);
    });

    it("setRefresh should update refresh counter", () => {
        service.setRefresh(5);
        expect(service.refresh()).toBe(5);
    });

    it("setIsSharedDS should update isSharedDS flag", () => {
        service.setIsSharedDS(true);
        expect(service.isSharedDS()).toBeTrue();
    });
});
