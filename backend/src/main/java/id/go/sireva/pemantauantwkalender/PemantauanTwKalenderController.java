package id.go.sireva.pemantauantwkalender;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/pemantauan-tw-kalender")
public class PemantauanTwKalenderController {

    private final PemantauanTwKalenderService service;

    public PemantauanTwKalenderController(PemantauanTwKalenderService service) {
        this.service = service;
    }

    @GetMapping
    public PemantauanTwKalenderResponse find(@RequestParam int tahun) {
        return service.findByTahun(tahun);
    }

    @PutMapping
    public PemantauanTwKalenderResponse save(@RequestBody PemantauanTwKalenderRequest request) {
        return service.save(request);
    }
}